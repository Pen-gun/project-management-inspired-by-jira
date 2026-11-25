import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";

import { sessionMiddleware } from "@/lib/session-middelware";
import { prisma } from "@/lib/prismaHelper";
import { getMembers } from "@/features/members/utils";
import { MemberRole } from "@/features/members/types";
import type { Prisma } from "@/generated/prisma/client";

import {
    bulkUpdateTasksSchema,
    createTaskSchema,
    getTasksQuerySchema,
    updateTaskSchema,
} from "../schemas";
import { TASK_STATUSES, TaskStatus } from "../types";

const POSITION_STEP = 1000;
const MAX_TASKS = 1000;

const userSelect = {
    id: true,
    fullName: true,
    email: true,
    profileImageUrl: true,
} as const;

export const taskInclude = {
    project: { select: { id: true, name: true, imageUrl: true, workspaceId: true } },
    assignee: { select: userSelect },
    reporter: { select: userSelect },
    _count: { select: { comments: true } },
} satisfies Prisma.TaskInclude;

/** Loads a task together with the caller's membership of the task's workspace. */
const getTaskWithMembership = async (taskId: string, userId: string) => {
    const task = await prisma.task.findUnique({
        where: { id: taskId },
        include: { project: { select: { workspaceId: true, ownerId: true } } },
    });
    if (!task) return { task: null, member: null };

    const member = await getMembers({ workspaceId: task.project.workspaceId, userId });
    return { task, member };
};

/** The assignee must belong to the same workspace, otherwise tasks could leak to outsiders. */
const isWorkspaceMember = async (workspaceId: string, userId: string) => {
    const member = await getMembers({ workspaceId, userId });
    return Boolean(member);
};

const nextPosition = async (projectId: string, status: TaskStatus) => {
    const last = await prisma.task.findFirst({
        where: { projectId, status },
        orderBy: { position: "desc" },
        select: { position: true },
    });
    return (last?.position ?? 0) + POSITION_STEP;
};

const app = new Hono()
    .get(
        "/",
        sessionMiddleware,
        zValidator("query", getTasksQuerySchema),
        async (c) => {
            const user = c.get("user");
            const { workspaceId, projectId, assigneeId, status, priority, search, dueDate } =
                c.req.valid("query");

            const member = await getMembers({ workspaceId, userId: user.id });
            if (!member) {
                return c.json({ error: "Unauthorized" }, 401);
            }

            const where: Prisma.TaskWhereInput = {
                project: { workspaceId },
            };
            if (projectId) where.projectId = projectId;
            if (assigneeId) where.assigneeId = assigneeId === "me" ? user.id : assigneeId;
            if (status) where.status = status;
            if (priority) where.priority = priority;
            if (search) where.title = { contains: search, mode: "insensitive" };
            if (dueDate) {
                const day = new Date(dueDate);
                if (!Number.isNaN(day.getTime())) {
                    const start = new Date(day);
                    start.setHours(0, 0, 0, 0);
                    const end = new Date(start);
                    end.setDate(end.getDate() + 1);
                    where.dueDate = { gte: start, lt: end };
                }
            }

            const tasks = await prisma.task.findMany({
                where,
                include: taskInclude,
                orderBy: [{ position: "asc" }, { createdAt: "desc" }],
                take: MAX_TASKS,
            });

            return c.json({ data: tasks });
        }
    )
    .get(
        "/analytics",
        sessionMiddleware,
        zValidator("query", z.object({ workspaceId: z.string().min(1), projectId: z.string().optional() })),
        async (c) => {
            const user = c.get("user");
            const { workspaceId, projectId } = c.req.valid("query");

            const member = await getMembers({ workspaceId, userId: user.id });
            if (!member) {
                return c.json({ error: "Unauthorized" }, 401);
            }

            const base: Prisma.TaskWhereInput = {
                project: { workspaceId },
                ...(projectId ? { projectId } : {}),
            };
            const now = new Date();

            const [total, assignedToMe, completed, overdue, byStatus, byPriority] = await Promise.all([
                prisma.task.count({ where: base }),
                prisma.task.count({ where: { ...base, assigneeId: user.id, status: { not: TaskStatus.DONE } } }),
                prisma.task.count({ where: { ...base, status: TaskStatus.DONE } }),
                prisma.task.count({
                    where: { ...base, status: { not: TaskStatus.DONE }, dueDate: { lt: now } },
                }),
                prisma.task.groupBy({ by: ["status"], where: base, _count: { _all: true } }),
                prisma.task.groupBy({ by: ["priority"], where: base, _count: { _all: true } }),
            ]);

            const statusCounts = Object.fromEntries(TASK_STATUSES.map((s) => [s, 0])) as Record<TaskStatus, number>;
            for (const row of byStatus) statusCounts[row.status as TaskStatus] = row._count._all;

            const priorityCounts: Record<string, number> = {};
            for (const row of byPriority) priorityCounts[row.priority] = row._count._all;

            return c.json({
                data: {
                    total,
                    assignedToMe,
                    completed,
                    incomplete: total - completed,
                    overdue,
                    byStatus: statusCounts,
                    byPriority: priorityCounts,
                },
            });
        }
    )
    .get("/:taskId", sessionMiddleware, async (c) => {
        const user = c.get("user");
        const { taskId } = c.req.param();

        const { task, member } = await getTaskWithMembership(taskId, user.id);
        if (!task) return c.json({ error: "Task not found" }, 404);
        if (!member) return c.json({ error: "Unauthorized" }, 401);

        const full = await prisma.task.findUnique({ where: { id: taskId }, include: taskInclude });
        return c.json({ data: full! });
    })
    .post("/", sessionMiddleware, zValidator("json", createTaskSchema), async (c) => {
        const user = c.get("user");
        const { workspaceId, projectId, assigneeId, status, priority, title, description, dueDate } =
            c.req.valid("json");

        const member = await getMembers({ workspaceId, userId: user.id });
        if (!member) {
            return c.json({ error: "Unauthorized" }, 401);
        }

        const project = await prisma.project.findFirst({ where: { id: projectId, workspaceId } });
        if (!project) {
            return c.json({ error: "Project not found in this workspace" }, 404);
        }

        if (assigneeId && !(await isWorkspaceMember(workspaceId, assigneeId))) {
            return c.json({ error: "Assignee is not a member of this workspace" }, 400);
        }

        const task = await prisma.task.create({
            data: {
                title,
                description: description || null,
                status,
                priority,
                dueDate: dueDate ?? null,
                projectId,
                assigneeId,
                reporterId: user.id,
                position: await nextPosition(projectId, status),
            },
            include: taskInclude,
        });

        return c.json({ data: task }, 201);
    })
    .patch("/:taskId", sessionMiddleware, zValidator("json", updateTaskSchema), async (c) => {
        const user = c.get("user");
        const { taskId } = c.req.param();
        const values = c.req.valid("json");

        const { task, member } = await getTaskWithMembership(taskId, user.id);
        if (!task) return c.json({ error: "Task not found" }, 404);
        if (!member) return c.json({ error: "Unauthorized" }, 401);

        const workspaceId = task.project.workspaceId;

        if (values.projectId && values.projectId !== task.projectId) {
            const project = await prisma.project.findFirst({ where: { id: values.projectId, workspaceId } });
            if (!project) return c.json({ error: "Project not found in this workspace" }, 404);
        }

        if (values.assigneeId && !(await isWorkspaceMember(workspaceId, values.assigneeId))) {
            return c.json({ error: "Assignee is not a member of this workspace" }, 400);
        }

        const data: Prisma.TaskUncheckedUpdateInput = {};
        if (values.title !== undefined) data.title = values.title;
        if (values.description !== undefined) data.description = values.description || null;
        if (values.priority !== undefined) data.priority = values.priority;
        if (values.dueDate !== undefined) data.dueDate = values.dueDate;
        if (values.assigneeId !== undefined) data.assigneeId = values.assigneeId;
        if (values.projectId !== undefined) data.projectId = values.projectId;
        if (values.status !== undefined) data.status = values.status;

        // Moving to a different column/project drops the task at the bottom of its new column.
        const targetProject = values.projectId ?? task.projectId;
        const targetStatus = (values.status ?? task.status) as TaskStatus;
        if (targetProject !== task.projectId || targetStatus !== task.status) {
            data.position = await nextPosition(targetProject, targetStatus);
        }

        const updated = await prisma.task.update({
            where: { id: taskId },
            data,
            include: taskInclude,
        });

        return c.json({ data: updated });
    })
    .delete("/:taskId", sessionMiddleware, async (c) => {
        const user = c.get("user");
        const { taskId } = c.req.param();

        const { task, member } = await getTaskWithMembership(taskId, user.id);
        if (!task) return c.json({ error: "Task not found" }, 404);
        if (!member) return c.json({ error: "Unauthorized" }, 401);

        const canDelete =
            member.role === MemberRole.ADMIN ||
            task.reporterId === user.id ||
            task.project.ownerId === user.id;
        if (!canDelete) {
            return c.json({ error: "Only admins, the project owner or the reporter can delete this task" }, 403);
        }

        await prisma.task.delete({ where: { id: taskId } });
        return c.json({ data: { id: taskId, projectId: task.projectId, workspaceId: task.project.workspaceId } });
    })
    .post("/bulk-update", sessionMiddleware, zValidator("json", bulkUpdateTasksSchema), async (c) => {
        const user = c.get("user");
        const { tasks } = c.req.valid("json");

        const ids = [...new Set(tasks.map((t) => t.id))];
        // Only tasks inside workspaces the caller belongs to are touched.
        const allowed = await prisma.task.findMany({
            where: {
                id: { in: ids },
                project: { workspace: { members: { some: { userId: user.id } } } },
            },
            select: { id: true },
        });

        if (allowed.length !== ids.length) {
            return c.json({ error: "One or more tasks were not found or are not accessible" }, 403);
        }

        // Sequential inside one transaction: all-or-nothing, and one query at a time on the connection.
        await prisma.$transaction(async (tx) => {
            for (const t of tasks) {
                await tx.task.update({
                    where: { id: t.id },
                    data: { status: t.status, position: t.position },
                });
            }
        });

        return c.json({ data: { updated: tasks.length } });
    });

export default app;

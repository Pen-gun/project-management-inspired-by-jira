import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";

import { sessionMiddleware } from "@/lib/session-middelware";
import { prisma } from "@/lib/prismaHelper";
import { getMembers } from "@/features/members/utils";
import { MemberRole } from "@/features/members/types";

import { createCommentSchema } from "../schemas";

const authorSelect = {
    id: true,
    fullName: true,
    email: true,
    profileImageUrl: true,
} as const;

/** Returns the caller's membership in the workspace that owns the task, or null. */
const getMembershipForTask = async (taskId: string, userId: string) => {
    const task = await prisma.task.findUnique({
        where: { id: taskId },
        select: { project: { select: { workspaceId: true } } },
    });
    if (!task) return { found: false as const, member: null };
    const member = await getMembers({ workspaceId: task.project.workspaceId, userId });
    return { found: true as const, member };
};

const app = new Hono()
    .get(
        "/",
        sessionMiddleware,
        zValidator("query", z.object({ taskId: z.string().min(1) })),
        async (c) => {
            const user = c.get("user");
            const { taskId } = c.req.valid("query");

            const { found, member } = await getMembershipForTask(taskId, user.id);
            if (!found) return c.json({ error: "Task not found" }, 404);
            if (!member) return c.json({ error: "Unauthorized" }, 401);

            const comments = await prisma.comment.findMany({
                where: { taskId },
                include: { author: { select: authorSelect } },
                orderBy: { createdAt: "asc" },
                take: 500,
            });

            return c.json({ data: comments });
        }
    )
    .post("/", sessionMiddleware, zValidator("json", createCommentSchema), async (c) => {
        const user = c.get("user");
        const { taskId, body } = c.req.valid("json");

        const { found, member } = await getMembershipForTask(taskId, user.id);
        if (!found) return c.json({ error: "Task not found" }, 404);
        if (!member) return c.json({ error: "Unauthorized" }, 401);

        const comment = await prisma.comment.create({
            data: { taskId, body, authorId: user.id },
            include: { author: { select: authorSelect } },
        });

        return c.json({ data: comment }, 201);
    })
    .delete("/:commentId", sessionMiddleware, async (c) => {
        const user = c.get("user");
        const { commentId } = c.req.param();

        const comment = await prisma.comment.findUnique({
            where: { id: commentId },
            select: { id: true, taskId: true, authorId: true },
        });
        if (!comment) return c.json({ error: "Comment not found" }, 404);

        const { member } = await getMembershipForTask(comment.taskId, user.id);
        if (!member) return c.json({ error: "Unauthorized" }, 401);

        if (comment.authorId !== user.id && member.role !== MemberRole.ADMIN) {
            return c.json({ error: "You can only delete your own comments" }, 403);
        }

        await prisma.comment.delete({ where: { id: commentId } });
        return c.json({ data: { id: comment.id, taskId: comment.taskId } });
    });

export default app;

import { sessionMiddleware } from '@/lib/session-middelware';
import { Hono } from 'hono'
import { z } from 'zod'
import { zValidator } from '@hono/zod-validator';
import { prisma } from '@/lib/prismaHelper';
import { createProjectSchema, updateProjectSchema } from '../schemas';
import { deleteFromS3 } from '@/lib/s3';

const app = new Hono()
    .get('/',
        sessionMiddleware,
        zValidator("query", z.object({ workspaceId: z.string() })),
        async (c) => {
            const user = c.get("user");
            const { workspaceId } = c.req.valid("query");

            if (!workspaceId) {
                return c.json({ error: "workspaceId is required" }, 400);
            }

            const member = await prisma.workspaceMember.findFirst({
                where: {
                    userId: user.id,
                    workspaceId
                }
            })
            if (!member) {
                return c.json({ error: "Unauthorized" }, 401);
            }
            const projects = await prisma.project.findMany({
                where: {
                    workspaceId
                },
                orderBy: { createdAt: "asc" },
            });
            return c.json(projects);
        }
    )
    .post(
        '/',
        sessionMiddleware,
        zValidator("form", createProjectSchema),
        async (c) => {
            const user = c.get("user");
            const { name, workspaceId, description } = c.req.valid("form");

            const member = await prisma.workspaceMember.findFirst({
                where: {
                    userId: user.id,
                    workspaceId
                }
            })
            if (!member) {
                return c.json({ error: "Unauthorized" }, 401);
            }

            const project = await prisma.project.create({
                data: {
                    name,
                    workspaceId,
                    ownerId: user.id,
                    description,
                },
            });
            if (!project) {
                return c.json({ error: "Failed to create project" }, 500);
            }
            return c.json(project, 201);
        }
    )
    .get(
        '/:projectId',
        sessionMiddleware,
        async (c) => {
            const user = c.get("user");
            const { projectId } = c.req.param();

            const project = await prisma.project.findFirst({
                where: {
                    id: projectId,
                    workspace: { members: { some: { userId: user.id } } },
                },
            });
            if (!project) {
                return c.json({ error: "Project not found" }, 404);
            }
            return c.json({ data: project });
        }
    )
    .patch(
        '/:projectId',
        sessionMiddleware,
        zValidator("json", updateProjectSchema),
        async (c) => {
            const user = c.get("user");
            const { projectId } = c.req.param();
            const { name, description } = c.req.valid("json");

            const access = await getProjectManageAccess(projectId, user.id);
            if (access === "not_found") {
                return c.json({ error: "Project not found" }, 404);
            }
            if (access === "forbidden") {
                return c.json({ error: "Only workspace admins or the project owner can edit this project" }, 403);
            }

            const project = await prisma.project.update({
                where: { id: projectId },
                data: { name, description: description || null },
            });
            return c.json({ data: project });
        }
    )
    .delete(
        '/:projectId',
        sessionMiddleware,
        async (c) => {
            const user = c.get("user");
            const { projectId } = c.req.param();

            const access = await getProjectManageAccess(projectId, user.id);
            if (access === "not_found") {
                return c.json({ error: "Project not found" }, 404);
            }
            if (access === "forbidden") {
                return c.json({ error: "Only workspace admins or the project owner can delete this project" }, 403);
            }

            // Tasks and comments cascade via onDelete: Cascade.
            const project = await prisma.project.delete({ where: { id: projectId } });

            if (project.imageKey) {
                try {
                    await deleteFromS3(project.imageKey);
                } catch (error) {
                    console.error("Failed to delete project image:", error);
                }
            }

            return c.json({ data: { id: project.id, workspaceId: project.workspaceId } });
        }
    )

/** Owner of the project or an ADMIN of its workspace may edit/delete it. */
const getProjectManageAccess = async (projectId: string, userId: string) => {
    const project = await prisma.project.findUnique({
        where: { id: projectId },
        select: { ownerId: true, workspaceId: true },
    });
    if (!project) return "not_found" as const;

    const member = await prisma.workspaceMember.findFirst({
        where: { workspaceId: project.workspaceId, userId },
    });
    if (!member) return "not_found" as const;
    if (project.ownerId === userId || member.role === "ADMIN") return "ok" as const;
    return "forbidden" as const;
};

export default app;
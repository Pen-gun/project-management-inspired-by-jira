import { getSession } from "@/lib/getSessionClient";
import { prisma } from "@/lib/prismaHelper";

interface GetProjectProps {
    projectId: string;
};

export const getProject = async ({ projectId }: GetProjectProps) => {
    const session = await getSession();

    if (!session) {
        return null;
    }

    const project = await prisma.project.findFirst({
        where: {
            id: projectId,
            workspace: {
                members: {
                    some: {
                        userId: session.userId,
                    },
                },
            },
        },
    });
    if (!project) {
        return null;
    }

    return project;
};

/** Project plus whether the current user may edit/delete it (owner or workspace admin). */
export const getProjectWithRole = async ({ projectId }: GetProjectProps) => {
    const session = await getSession();
    if (!session) return null;

    const project = await prisma.project.findFirst({
        where: {
            id: projectId,
            workspace: { members: { some: { userId: session.userId } } },
        },
        include: {
            workspace: {
                select: {
                    members: { where: { userId: session.userId }, select: { role: true } },
                },
            },
        },
    });
    if (!project) return null;

    const role = project.workspace.members[0]?.role;
    const canManage = project.ownerId === session.userId || role === "ADMIN";
    return { project, canManage };
};

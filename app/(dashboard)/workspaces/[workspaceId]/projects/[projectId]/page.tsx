import { PencilIcon } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/features/auth/queries";
import { ProjectAvatar } from "@/features/projects/components/project-avatar";
import { getProject } from "@/features/projects/queries";
import { Analytics } from "@/features/tasks/components/analytics";
import { TaskViewSwitcher } from "@/features/tasks/components/task-view-switcher";

interface ProjectIdPageProps {
    params: Promise<{
        workspaceId: string;
        projectId: string;
    }>;
}

const ProjectIdPage = async ({ params }: ProjectIdPageProps) => {
    const { projectId } = await params;
    const user = await getCurrentUser();
    if (!user) {
        redirect("/sign-in");
    }
    const initialValues = await getProject({ projectId });
    if (!initialValues) {
        throw new Error("Project not found");
    }
    return (
        <div className="flex flex-col gap-y-4">
            <div className="flex items-center justify-between gap-x-2">
                <div className="flex items-center gap-x-2 min-w-0">
                    <ProjectAvatar name={initialValues.name} imageUrl={initialValues.imageUrl} />
                    <div className="min-w-0">
                        <p className="text-lg font-semibold truncate">{initialValues.name}</p>
                        {initialValues.description && (
                            <p className="text-sm text-muted-foreground truncate">{initialValues.description}</p>
                        )}
                    </div>
                </div>
                <Button variant="secondary" size="sm" asChild>
                    <Link href={`/workspaces/${initialValues.workspaceId}/projects/${initialValues.id}/settings`}>
                        <PencilIcon className="size-4 mr-2" />
                        Edit Project
                    </Link>
                </Button>
            </div>
            <Analytics workspaceId={initialValues.workspaceId} projectId={initialValues.id} />
            <TaskViewSwitcher projectId={initialValues.id} />
        </div>
    );
};
export default ProjectIdPage;

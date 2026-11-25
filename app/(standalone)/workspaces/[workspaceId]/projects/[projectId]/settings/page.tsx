import { redirect } from "next/navigation";

import { getCurrentUser } from "@/features/auth/queries";
import { EditProjectForm } from "@/features/projects/components/edit-project-form";
import { getProjectWithRole } from "@/features/projects/queries";

interface ProjectSettingsPageProps {
    params: Promise<{
        workspaceId: string;
        projectId: string;
    }>;
}

const ProjectSettingsPage = async ({ params }: ProjectSettingsPageProps) => {
    const { workspaceId, projectId } = await params;
    const user = await getCurrentUser();
    if (!user) redirect("/sign-in");

    const result = await getProjectWithRole({ projectId });
    if (!result) redirect(`/workspaces/${workspaceId}`);

    // Authorization: only the project owner or a workspace admin can edit.
    if (!result.canManage) redirect(`/workspaces/${workspaceId}/projects/${projectId}`);

    const { project } = result;
    return (
        <div className="w-full lg:max-w-4xl xl:max-w-5xl">
            <EditProjectForm
                initialProject={{
                    id: project.id,
                    name: project.name,
                    description: project.description,
                    workspaceId: project.workspaceId,
                    imageUrl: project.imageUrl,
                }}
            />
        </div>
    );
};

export default ProjectSettingsPage;

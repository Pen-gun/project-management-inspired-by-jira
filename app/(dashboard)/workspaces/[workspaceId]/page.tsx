import { redirect } from "next/navigation";

import { getCurrentUser } from "@/features/auth/queries";
import { getWorkspace } from "@/features/workspaces/queries";
import { WorkspaceHome } from "@/features/workspaces/components/workspace-home";

interface WorkspaceIdPageProps {
    params: Promise<{ workspaceId: string }>;
}

const WorkspaceIdPage = async ({ params }: WorkspaceIdPageProps) => {
    const { workspaceId } = await params;
    const user = await getCurrentUser();
    if (!user) redirect("/sign-in");

    const workspace = await getWorkspace({ workspaceId });
    if (!workspace) redirect("/");

    return <WorkspaceHome workspaceId={workspaceId} />;
};

export default WorkspaceIdPage;

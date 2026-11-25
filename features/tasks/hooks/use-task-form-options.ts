import { useMemo } from "react";

import { useGetMembers } from "@/features/members/api/use-get-members";
import { useGetProjects } from "@/features/projects/api/use-get-projects";

import type { TaskFormOption } from "../components/task-form";

/** Projects and members of a workspace, shaped for the task form's selects. */
export const useTaskFormOptions = (workspaceId: string) => {
    const { data: projects, isPending: isPendingProjects } = useGetProjects({ workspaceId });
    const { data: members, isPending: isPendingMembers } = useGetMembers({ workspaceId });

    const projectOptions = useMemo<TaskFormOption[]>(
        () => (projects ?? []).map((p) => ({ id: p.id, name: p.name, imageUrl: p.imageUrl })),
        [projects]
    );

    const memberOptions = useMemo<TaskFormOption[]>(
        () =>
            (members?.data.member ?? []).map((m) => ({
                id: m.userId,
                name: m.fullName || m.email,
                imageUrl: m.profileImageUrl,
            })),
        [members]
    );

    return {
        projectOptions,
        memberOptions,
        // isPending (not isLoading) so SSR and the first client render agree.
        isPending: isPendingProjects || isPendingMembers,
    };
};

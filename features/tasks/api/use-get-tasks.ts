import { useQuery } from "@tanstack/react-query";

import { client } from "@/lib/rcp";
import type { Task, TaskPriority, TaskStatus } from "../types";

interface UseGetTasksProps {
    workspaceId: string;
    projectId?: string | null;
    assigneeId?: string | null;
    status?: TaskStatus | null;
    priority?: TaskPriority | null;
    search?: string | null;
    dueDate?: string | null;
    enabled?: boolean;
}

export const useGetTasks = ({
    workspaceId,
    projectId,
    assigneeId,
    status,
    priority,
    search,
    dueDate,
    enabled = true,
}: UseGetTasksProps) => {
    return useQuery({
        queryKey: ["tasks", workspaceId, { projectId, assigneeId, status, priority, search, dueDate }],
        enabled: enabled && Boolean(workspaceId),
        queryFn: async () => {
            const response = await client.api.tasks.$get({
                query: {
                    workspaceId,
                    projectId: projectId ?? undefined,
                    assigneeId: assigneeId ?? undefined,
                    status: status ?? undefined,
                    priority: priority ?? undefined,
                    search: search || undefined,
                    dueDate: dueDate ?? undefined,
                },
            });
            if (!response.ok) {
                const errorBody = (await response.json().catch(() => null)) as { error?: string } | null;
                throw new Error(errorBody?.error ?? "Failed to fetch tasks");
            }
            const { data } = await response.json();
            return data as unknown as Task[];
        },
    });
};

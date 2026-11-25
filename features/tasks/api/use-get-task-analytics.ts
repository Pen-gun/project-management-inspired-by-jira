import { useQuery } from "@tanstack/react-query";
import { InferResponseType } from "hono";

import { client } from "@/lib/rcp";

export type TaskAnalytics = InferResponseType<typeof client.api.tasks.analytics.$get, 200>["data"];

export const useGetTaskAnalytics = ({ workspaceId, projectId }: { workspaceId: string; projectId?: string }) => {
    return useQuery({
        queryKey: ["task-analytics", workspaceId, projectId ?? null],
        enabled: Boolean(workspaceId),
        queryFn: async () => {
            const response = await client.api.tasks.analytics.$get({ query: { workspaceId, projectId } });
            if (!response.ok) {
                throw new Error("Failed to fetch analytics");
            }
            const { data } = await response.json();
            return data;
        },
    });
};

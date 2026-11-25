import { useQuery } from "@tanstack/react-query";

import { client } from "@/lib/rcp";
import type { Task } from "../types";

export const useGetTask = ({ taskId }: { taskId: string | null | undefined }) => {
    return useQuery({
        queryKey: ["task", taskId],
        enabled: Boolean(taskId),
        queryFn: async () => {
            const response = await client.api.tasks[":taskId"].$get({ param: { taskId: taskId! } });
            if (!response.ok) {
                const errorBody = (await response.json().catch(() => null)) as { error?: string } | null;
                throw new Error(errorBody?.error ?? "Failed to fetch task");
            }
            const { data } = await response.json();
            return data as unknown as Task;
        },
    });
};

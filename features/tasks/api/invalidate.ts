import type { QueryClient } from "@tanstack/react-query";

/** Every task mutation can affect lists, analytics and the single-task cache. */
export const invalidateTaskQueries = (queryClient: QueryClient, taskId?: string) => {
    queryClient.invalidateQueries({ queryKey: ["tasks"] });
    queryClient.invalidateQueries({ queryKey: ["task-analytics"] });
    if (taskId) queryClient.invalidateQueries({ queryKey: ["task", taskId] });
};

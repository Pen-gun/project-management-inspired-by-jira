import { useMutation, useQueryClient } from "@tanstack/react-query";
import { InferRequestType, InferResponseType } from "hono";

import { client } from "@/lib/rcp";
import { invalidateTaskQueries } from "./invalidate";

type ResponseType = InferResponseType<(typeof client.api.tasks)["bulk-update"]["$post"], 200>;
type RequestType = InferRequestType<(typeof client.api.tasks)["bulk-update"]["$post"]>;

export const useBulkUpdateTasks = () => {
    const queryClient = useQueryClient();
    return useMutation<ResponseType, Error, RequestType>({
        mutationFn: async ({ json }) => {
            const response = await client.api.tasks["bulk-update"].$post({ json });
            if (!response.ok) {
                const errorBody = (await response.json().catch(() => null)) as { error?: string } | null;
                throw new Error(errorBody?.error ?? "Failed to update tasks");
            }
            return (await response.json()) as ResponseType;
        },
        // Refetch on success and failure so the board always ends on the server's real order.
        onSettled: () => invalidateTaskQueries(queryClient),
    });
};

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { InferRequestType, InferResponseType } from "hono";

import { client } from "@/lib/rcp";
import { invalidateTaskQueries } from "./invalidate";

type ResponseType = InferResponseType<(typeof client.api.tasks)[":taskId"]["$delete"], 200>;
type RequestType = InferRequestType<(typeof client.api.tasks)[":taskId"]["$delete"]>;

export const useDeleteTask = () => {
    const queryClient = useQueryClient();
    return useMutation<ResponseType, Error, RequestType>({
        mutationFn: async ({ param }) => {
            const response = await client.api.tasks[":taskId"].$delete({ param });
            if (!response.ok) {
                const errorBody = (await response.json().catch(() => null)) as { error?: string } | null;
                throw new Error(errorBody?.error ?? "Failed to delete task");
            }
            return (await response.json()) as ResponseType;
        },
        onSuccess: (_data, variables) => {
            invalidateTaskQueries(queryClient);
            queryClient.removeQueries({ queryKey: ["task", variables.param.taskId] });
        },
    });
};

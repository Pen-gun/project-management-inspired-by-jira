import { useMutation, useQueryClient } from "@tanstack/react-query";
import { InferRequestType, InferResponseType } from "hono";

import { client } from "@/lib/rcp";

type ResponseType = InferResponseType<(typeof client.api.comments)[":commentId"]["$delete"], 200>;
type RequestType = InferRequestType<(typeof client.api.comments)[":commentId"]["$delete"]>;

export const useDeleteComment = () => {
    const queryClient = useQueryClient();
    return useMutation<ResponseType, Error, RequestType>({
        mutationFn: async ({ param }) => {
            const response = await client.api.comments[":commentId"].$delete({ param });
            if (!response.ok) {
                const errorBody = (await response.json().catch(() => null)) as { error?: string } | null;
                throw new Error(errorBody?.error ?? "Failed to delete comment");
            }
            return (await response.json()) as ResponseType;
        },
        onSuccess: ({ data }) => {
            queryClient.invalidateQueries({ queryKey: ["comments", data.taskId] });
            queryClient.invalidateQueries({ queryKey: ["tasks"] });
        },
    });
};

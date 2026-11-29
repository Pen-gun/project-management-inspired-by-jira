import { useMutation, useQueryClient } from "@tanstack/react-query";
import { InferRequestType, InferResponseType } from "hono";

import { client } from "@/lib/rcp";

type ResponseType = InferResponseType<typeof client.api.comments.$post, 201>;
type RequestType = InferRequestType<typeof client.api.comments.$post>;

export const useCreateComment = () => {
    const queryClient = useQueryClient();
    return useMutation<ResponseType, Error, RequestType>({
        mutationFn: async ({ json }) => {
            const response = await client.api.comments.$post({ json });
            if (!response.ok) {
                const errorBody = (await response.json().catch(() => null)) as { error?: string } | null;
                throw new Error(errorBody?.error ?? "Failed to add comment");
            }
            return (await response.json()) as ResponseType;
        },
        onSuccess: (_data, variables) => {
            queryClient.invalidateQueries({ queryKey: ["comments", variables.json.taskId] });
            queryClient.invalidateQueries({ queryKey: ["tasks"] });
        },
    });
};

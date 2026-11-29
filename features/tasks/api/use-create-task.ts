import { useMutation, useQueryClient } from "@tanstack/react-query";
import { InferRequestType, InferResponseType } from "hono";

import { client } from "@/lib/rcp";
import { invalidateTaskQueries } from "./invalidate";

type ResponseType = InferResponseType<typeof client.api.tasks.$post, 201>;
type RequestType = InferRequestType<typeof client.api.tasks.$post>;

export const useCreateTask = () => {
    const queryClient = useQueryClient();
    return useMutation<ResponseType, Error, RequestType>({
        mutationFn: async ({ json }) => {
            const response = await client.api.tasks.$post({ json });
            if (!response.ok) {
                const errorBody = (await response.json().catch(() => null)) as { error?: string } | null;
                throw new Error(errorBody?.error ?? "Failed to create task");
            }
            return (await response.json()) as ResponseType;
        },
        onSuccess: () => invalidateTaskQueries(queryClient),
    });
};

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { InferRequestType, InferResponseType } from "hono";

import { client } from "@/lib/rcp";

type ResponseType = InferResponseType<(typeof client.api.projects)[":projectId"]["$patch"], 200>;
type RequestType = InferRequestType<(typeof client.api.projects)[":projectId"]["$patch"]>;

export const useUpdateProject = () => {
    const queryClient = useQueryClient();
    return useMutation<ResponseType, Error, RequestType>({
        mutationFn: async ({ param, json }) => {
            const response = await client.api.projects[":projectId"].$patch({ param, json });
            if (!response.ok) {
                const errorBody = (await response.json().catch(() => null)) as { error?: string } | null;
                throw new Error(errorBody?.error ?? "Failed to update project");
            }
            return (await response.json()) as ResponseType;
        },
        onSuccess: ({ data }) => {
            queryClient.invalidateQueries({ queryKey: ["Projects", data.workspaceId] });
            queryClient.invalidateQueries({ queryKey: ["project", data.id] });
            queryClient.invalidateQueries({ queryKey: ["tasks"] });
        },
    });
};

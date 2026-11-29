import { useQuery } from "@tanstack/react-query";
import { InferResponseType } from "hono";

import { client } from "@/lib/rcp";

export type CommentWithAuthor = InferResponseType<typeof client.api.comments.$get, 200>["data"][number];

export const useGetComments = ({ taskId }: { taskId: string }) => {
    return useQuery({
        queryKey: ["comments", taskId],
        enabled: Boolean(taskId),
        queryFn: async () => {
            const response = await client.api.comments.$get({ query: { taskId } });
            if (!response.ok) {
                throw new Error("Failed to fetch comments");
            }
            const { data } = await response.json();
            return data;
        },
    });
};

import { z } from "zod";

export const createCommentSchema = z.object({
    taskId: z.string().min(1),
    body: z.string().trim().min(1, "Comment cannot be empty").max(5000, "Comment is too long"),
});

export const commentFormSchema = createCommentSchema.pick({ body: true });

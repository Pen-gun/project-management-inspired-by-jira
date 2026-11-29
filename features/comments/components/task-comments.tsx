"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { formatDistanceToNow } from "date-fns";
import { MessageSquareIcon, TrashIcon } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

import { DottedSeparator } from "@/components/dotted-seperator";
import { toast } from "@/components/toaster";
import { UserAvatar } from "@/components/user-avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useCurrent } from "@/features/auth/api/use-current";
import { useConfirm } from "@/hooks/use-confirm";

import { useCreateComment } from "../api/use-create-comment";
import { useDeleteComment } from "../api/use-delete-comment";
import { useGetComments } from "../api/use-get-comments";
import { commentFormSchema } from "../schemas";

export const TaskComments = ({ taskId }: { taskId: string }) => {
    const { data: comments, isPending } = useGetComments({ taskId });
    const { data: currentUser } = useCurrent();
    const { mutate: createComment, isPending: isCreating } = useCreateComment();
    const { mutate: deleteComment, isPending: isDeleting } = useDeleteComment();

    const [ConfirmDialog, confirm] = useConfirm(
        "Delete comment",
        "This comment will be permanently deleted.",
        "destructive"
    );

    const form = useForm<z.infer<typeof commentFormSchema>>({
        resolver: zodResolver(commentFormSchema),
        defaultValues: { body: "" },
    });

    const onSubmit = (values: z.infer<typeof commentFormSchema>) => {
        createComment(
            { json: { taskId, body: values.body } },
            {
                onSuccess: () => form.reset(),
                onError: (error) => toast.error(error.message),
            }
        );
    };

    const onDelete = async (commentId: string) => {
        const ok = await confirm();
        if (!ok) return;
        deleteComment(
            { param: { commentId } },
            { onError: (error) => toast.error(error.message) }
        );
    };

    return (
        <div className="p-4 border rounded-lg">
            <ConfirmDialog />
            <div className="flex items-center gap-x-2">
                <MessageSquareIcon className="size-4 text-neutral-500" />
                <p className="text-lg font-semibold">Comments</p>
                {comments && <span className="text-sm text-muted-foreground">({comments.length})</span>}
            </div>
            <DottedSeparator className="my-4" />

            <div className="flex flex-col gap-y-4">
                {isPending && (
                    <>
                        <Skeleton className="h-14 w-full" />
                        <Skeleton className="h-14 w-full" />
                    </>
                )}
                {!isPending && comments?.length === 0 && (
                    <p className="text-sm text-muted-foreground">No comments yet. Start the conversation.</p>
                )}
                {comments?.map((comment) => {
                    const authorName = comment.author.fullName || comment.author.email;
                    const canDelete = currentUser?.id === comment.author.id;
                    return (
                        <div key={comment.id} className="group flex gap-x-3">
                            <UserAvatar name={authorName} imageUrl={comment.author.profileImageUrl} size="sm" />
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-x-2">
                                    <span className="text-sm font-medium">{authorName}</span>
                                    <span className="text-xs text-muted-foreground">
                                        {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
                                    </span>
                                    {canDelete && (
                                        <button
                                            type="button"
                                            aria-label="Delete comment"
                                            disabled={isDeleting}
                                            onClick={() => onDelete(comment.id)}
                                            className="ml-auto rounded-sm p-1 text-neutral-400 opacity-0 transition hover:text-amber-700 group-hover:opacity-100 focus:opacity-100"
                                        >
                                            <TrashIcon className="size-3.5" />
                                        </button>
                                    )}
                                </div>
                                <p className="mt-1 text-sm text-neutral-700 whitespace-pre-wrap break-words">
                                    {comment.body}
                                </p>
                            </div>
                        </div>
                    );
                })}
            </div>

            <DottedSeparator className="my-4" />
            <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-y-2">
                <Controller
                    name="body"
                    control={form.control}
                    render={({ field, fieldState }) => (
                        <>
                            <Textarea
                                {...field}
                                rows={3}
                                placeholder="Write a comment..."
                                aria-invalid={fieldState.invalid}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                                        e.preventDefault();
                                        form.handleSubmit(onSubmit)();
                                    }
                                }}
                            />
                            {fieldState.error && (
                                <p className="text-xs text-destructive">{fieldState.error.message}</p>
                            )}
                        </>
                    )}
                />
                <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">Ctrl + Enter to send</span>
                    <Button type="submit" size="sm" disabled={isCreating}>
                        {isCreating ? "Posting..." : "Comment"}
                    </Button>
                </div>
            </form>
        </div>
    );
};

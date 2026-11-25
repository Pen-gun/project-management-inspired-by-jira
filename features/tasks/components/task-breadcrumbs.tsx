"use client";

import { ChevronRightIcon, TrashIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { toast } from "@/components/toaster";
import { Button } from "@/components/ui/button";
import { ProjectAvatar } from "@/features/projects/components/project-avatar";
import { useConfirm } from "@/hooks/use-confirm";

import { useDeleteTask } from "../api/use-delete-task";
import type { Task } from "../types";

export const TaskBreadcrumbs = ({ task }: { task: Task }) => {
    const router = useRouter();
    const { mutate, isPending } = useDeleteTask();
    const workspaceId = task.project.workspaceId;

    const [ConfirmDialog, confirm] = useConfirm(
        "Delete task",
        "This task and its comments will be permanently deleted.",
        "destructive"
    );

    const onDelete = async () => {
        const ok = await confirm();
        if (!ok) return;
        mutate(
            { param: { taskId: task.id } },
            {
                onSuccess: () => {
                    toast.success("Task deleted");
                    router.push(`/workspaces/${workspaceId}/projects/${task.projectId}`);
                },
                onError: (error) => toast.error(error.message),
            }
        );
    };

    return (
        <div className="flex items-center gap-x-2">
            <ConfirmDialog />
            <ProjectAvatar name={task.project.name} imageUrl={task.project.imageUrl} />
            <Link href={`/workspaces/${workspaceId}/projects/${task.projectId}`}>
                <p className="text-sm lg:text-lg font-semibold text-muted-foreground hover:opacity-75 transition">
                    {task.project.name}
                </p>
            </Link>
            <ChevronRightIcon className="size-4 lg:size-5 text-muted-foreground shrink-0" />
            <p className="text-sm lg:text-lg font-semibold truncate">{task.title}</p>
            <Button
                onClick={onDelete}
                disabled={isPending}
                className="ml-auto"
                variant="destructive"
                size="sm"
            >
                <TrashIcon className="size-4 lg:mr-2" />
                <span className="hidden lg:block">Delete Task</span>
            </Button>
        </div>
    );
};

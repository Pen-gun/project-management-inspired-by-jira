"use client";

import { ExternalLinkIcon, FolderIcon, PencilIcon, TrashIcon } from "lucide-react";
import { useRouter } from "next/navigation";

import { toast } from "@/components/toaster";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useConfirm } from "@/hooks/use-confirm";

import { useDeleteTask } from "../api/use-delete-task";
import { useEditTaskModal } from "../hooks/use-edit-task-modal";

interface TaskActionsProps {
    id: string;
    projectId: string;
    workspaceId: string;
    children: React.ReactNode;
}

export const TaskActions = ({ id, projectId, workspaceId, children }: TaskActionsProps) => {
    const router = useRouter();
    const { openModal } = useEditTaskModal();
    const { mutate, isPending } = useDeleteTask();

    const [ConfirmDialog, confirm] = useConfirm(
        "Delete task",
        "This task and its comments will be permanently deleted.",
        "destructive"
    );

    const onDelete = async () => {
        const ok = await confirm();
        if (!ok) return;
        mutate(
            { param: { taskId: id } },
            {
                onSuccess: () => toast.success("Task deleted"),
                onError: (error) => toast.error(error.message),
            }
        );
    };

    return (
        <div className="flex justify-end">
            <ConfirmDialog />
            <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>{children}</DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                    <DropdownMenuItem
                        className="font-medium p-2.5"
                        onClick={() => router.push(`/workspaces/${workspaceId}/tasks/${id}`)}
                    >
                        <ExternalLinkIcon className="size-4 mr-2 stroke-2" />
                        Task Details
                    </DropdownMenuItem>
                    <DropdownMenuItem
                        className="font-medium p-2.5"
                        onClick={() => router.push(`/workspaces/${workspaceId}/projects/${projectId}`)}
                    >
                        <FolderIcon className="size-4 mr-2 stroke-2" />
                        Open Project
                    </DropdownMenuItem>
                    <DropdownMenuItem className="font-medium p-2.5" onClick={() => openModal(id)}>
                        <PencilIcon className="size-4 mr-2 stroke-2" />
                        Edit Task
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                        className="font-medium p-2.5 text-amber-700 focus:text-amber-700"
                        disabled={isPending}
                        onClick={onDelete}
                    >
                        <TrashIcon className="size-4 mr-2 stroke-2" />
                        Delete Task
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
    );
};

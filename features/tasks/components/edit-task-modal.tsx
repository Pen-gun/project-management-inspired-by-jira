"use client";

import { ResponsiveModal } from "@/components/responsive-modal";
import { Spinner } from "@/components/spinner";
import { toast } from "@/components/toaster";
import { useWorkspaceId } from "@/features/workspaces/hooks/use-workspace-id";

import { useGetTask } from "../api/use-get-task";
import { useUpdateTask } from "../api/use-update-task";
import { useEditTaskModal } from "../hooks/use-edit-task-modal";
import { useTaskFormOptions } from "../hooks/use-task-form-options";
import { TaskForm } from "./task-form";

export const EditTaskModal = () => {
    const { taskId, closeModal } = useEditTaskModal();

    return (
        <ResponsiveModal open={Boolean(taskId)} onOpenChange={(open) => !open && closeModal()}>
            {taskId && <EditTaskFormWrapper taskId={taskId} onCancel={closeModal} />}
        </ResponsiveModal>
    );
};

const EditTaskFormWrapper = ({ taskId, onCancel }: { taskId: string; onCancel: () => void }) => {
    const workspaceId = useWorkspaceId();
    const { data: task, isPending: isPendingTask, isError } = useGetTask({ taskId });
    const { projectOptions, memberOptions, isPending: isPendingOptions } = useTaskFormOptions(workspaceId);
    const { mutate, isPending } = useUpdateTask();

    if (isPendingOptions || isPendingTask) {
        return (
            <div className="flex h-[400px] w-full items-center justify-center">
                <Spinner />
            </div>
        );
    }

    if (isError || !task) {
        return <p className="p-7 text-sm text-destructive">This task could not be loaded.</p>;
    }

    return (
        <TaskForm
            title="Edit task"
            submitLabel="Save Changes"
            pendingLabel="Saving..."
            isPending={isPending}
            projectOptions={projectOptions}
            memberOptions={memberOptions}
            defaultValues={{
                title: task.title,
                description: task.description ?? "",
                status: task.status,
                priority: task.priority,
                projectId: task.projectId,
                assigneeId: task.assigneeId ?? undefined,
                dueDate: task.dueDate ? new Date(task.dueDate) : undefined,
            }}
            onCancel={onCancel}
            onSubmit={(values) => {
                mutate(
                    {
                        param: { taskId },
                        json: {
                            ...values,
                            assigneeId: values.assigneeId ?? null,
                            dueDate: values.dueDate ? values.dueDate.toISOString() : null,
                        },
                    },
                    {
                        onSuccess: () => {
                            toast.success("Task updated", { description: values.title });
                            onCancel();
                        },
                        onError: (error) => toast.error(error.message),
                    }
                );
            }}
        />
    );
};

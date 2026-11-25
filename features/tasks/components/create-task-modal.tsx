"use client";

import { ResponsiveModal } from "@/components/responsive-modal";
import { Spinner } from "@/components/spinner";
import { toast } from "@/components/toaster";
import { useProjectId } from "@/features/projects/hooks/use-project-id";
import { useWorkspaceId } from "@/features/workspaces/hooks/use-workspace-id";

import { useCreateTask } from "../api/use-create-task";
import { useCreateTaskModal } from "../hooks/use-create-task-modal";
import { useTaskFormOptions } from "../hooks/use-task-form-options";
import { TaskStatus } from "../types";
import { TaskForm } from "./task-form";

export const CreateTaskModal = () => {
    const { isOpen, setIsOpen, closeModal, initialStatus } = useCreateTaskModal();

    return (
        <ResponsiveModal open={isOpen} onOpenChange={setIsOpen}>
            {isOpen && <CreateTaskFormWrapper onCancel={closeModal} initialStatus={initialStatus} />}
        </ResponsiveModal>
    );
};

const CreateTaskFormWrapper = ({
    onCancel,
    initialStatus,
}: {
    onCancel: () => void;
    initialStatus: TaskStatus | null;
}) => {
    const workspaceId = useWorkspaceId();
    const projectId = useProjectId();
    const { projectOptions, memberOptions, isPending: isPendingOptions } = useTaskFormOptions(workspaceId);
    const { mutate, isPending } = useCreateTask();

    if (isPendingOptions) {
        return (
            <div className="flex h-[400px] w-full items-center justify-center">
                <Spinner />
            </div>
        );
    }

    return (
        <TaskForm
            title="Create a new task"
            submitLabel="Create Task"
            pendingLabel="Creating..."
            isPending={isPending}
            projectOptions={projectOptions}
            memberOptions={memberOptions}
            defaultValues={{
                status: initialStatus ?? TaskStatus.TODO,
                projectId: projectId ?? (projectOptions.length === 1 ? projectOptions[0].id : ""),
            }}
            onCancel={onCancel}
            onSubmit={(values) => {
                mutate(
                    {
                        json: {
                            ...values,
                            workspaceId,
                            assigneeId: values.assigneeId ?? null,
                            dueDate: values.dueDate ? values.dueDate.toISOString() : null,
                        },
                    },
                    {
                        onSuccess: () => {
                            toast.success("Task created", { description: values.title });
                            onCancel();
                        },
                        onError: (error) => toast.error(error.message),
                    }
                );
            }}
        />
    );
};

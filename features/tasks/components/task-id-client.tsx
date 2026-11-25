"use client";

import { useParams } from "next/navigation";

import { DottedSeparator } from "@/components/dotted-seperator";
import { Spinner } from "@/components/spinner";
import { TaskComments } from "@/features/comments/components/task-comments";
import { useHydrated } from "@/hooks/use-hydrated";

import { useGetTask } from "../api/use-get-task";
import { TaskBreadcrumbs } from "./task-breadcrumbs";
import { TaskDescription } from "./task-description";
import { TaskOverview } from "./task-overview";

export const TaskIdClient = () => {
    const { taskId } = useParams<{ taskId: string }>();
    const hydrated = useHydrated();
    const { data: task, isPending, isError } = useGetTask({ taskId });

    if (!hydrated || isPending) {
        return (
            <div className="h-[300px] flex items-center justify-center">
                <Spinner />
            </div>
        );
    }

    if (isError || !task) {
        return (
            <div className="h-[300px] flex flex-col items-center justify-center gap-y-2">
                <p className="text-lg font-semibold">Task not found</p>
                <p className="text-sm text-muted-foreground">It may have been deleted, or you no longer have access.</p>
            </div>
        );
    }

    return (
        <div className="flex flex-col">
            <TaskBreadcrumbs task={task} />
            <DottedSeparator className="my-6" />
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2 flex flex-col gap-y-4">
                    <TaskDescription key={task.updatedAt} task={task} />
                    <TaskComments taskId={task.id} />
                </div>
                <TaskOverview task={task} />
            </div>
        </div>
    );
};

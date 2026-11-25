"use client";

import { formatDistanceToNow } from "date-fns";
import { PencilIcon } from "lucide-react";

import { DottedSeparator } from "@/components/dotted-seperator";
import { UserAvatar } from "@/components/user-avatar";
import { Button } from "@/components/ui/button";

import { useEditTaskModal } from "../hooks/use-edit-task-modal";
import type { Task, TaskUser } from "../types";
import { PriorityBadge, StatusBadge } from "./task-badges";
import { TaskDate } from "./task-date";

const OverviewProperty = ({ label, children }: { label: string; children: React.ReactNode }) => (
    <div className="flex items-start gap-x-2">
        <div className="min-w-[100px]">
            <p className="text-sm text-muted-foreground">{label}</p>
        </div>
        <div className="flex items-center gap-x-2 min-w-0">{children}</div>
    </div>
);

const Person = ({ user, empty }: { user: TaskUser | null; empty: string }) =>
    user ? (
        <>
            <UserAvatar name={user.fullName ?? user.email} imageUrl={user.profileImageUrl} size="sm" />
            <p className="text-sm font-medium truncate">{user.fullName ?? user.email}</p>
        </>
    ) : (
        <p className="text-sm text-muted-foreground">{empty}</p>
    );

export const TaskOverview = ({ task }: { task: Task }) => {
    const { openModal } = useEditTaskModal();

    return (
        <div className="flex flex-col gap-y-4 col-span-1">
            <div className="bg-muted rounded-lg p-4">
                <div className="flex items-center justify-between">
                    <p className="text-lg font-semibold">Overview</p>
                    <Button onClick={() => openModal(task.id)} size="sm" variant="secondary">
                        <PencilIcon className="size-4 mr-2" />
                        Edit
                    </Button>
                </div>
                <DottedSeparator className="my-4" />
                <div className="flex flex-col gap-y-4">
                    <OverviewProperty label="Status">
                        <StatusBadge status={task.status} />
                    </OverviewProperty>
                    <OverviewProperty label="Priority">
                        <PriorityBadge priority={task.priority} />
                    </OverviewProperty>
                    <OverviewProperty label="Assignee">
                        <Person user={task.assignee} empty="Unassigned" />
                    </OverviewProperty>
                    <OverviewProperty label="Reporter">
                        <Person user={task.reporter} empty="Unknown" />
                    </OverviewProperty>
                    <OverviewProperty label="Due Date">
                        <TaskDate value={task.dueDate} status={task.status} className="text-sm" />
                    </OverviewProperty>
                    <OverviewProperty label="Created">
                        <p className="text-sm text-neutral-600">
                            {formatDistanceToNow(new Date(task.createdAt), { addSuffix: true })}
                        </p>
                    </OverviewProperty>
                    <OverviewProperty label="Updated">
                        <p className="text-sm text-neutral-600">
                            {formatDistanceToNow(new Date(task.updatedAt), { addSuffix: true })}
                        </p>
                    </OverviewProperty>
                </div>
            </div>
        </div>
    );
};

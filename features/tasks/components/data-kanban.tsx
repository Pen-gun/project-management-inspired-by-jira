"use client";

import { CalendarIcon, MessageSquareIcon, MoreHorizontalIcon, PlusIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { DottedSeparator } from "@/components/dotted-seperator";
import { toast } from "@/components/toaster";
import { UserAvatar } from "@/components/user-avatar";
import { Button } from "@/components/ui/button";
import { ProjectAvatar } from "@/features/projects/components/project-avatar";
import { cn } from "@/lib/utils";

import { useBulkUpdateTasks } from "../api/use-bulk-update-tasks";
import { useCreateTaskModal } from "../hooks/use-create-task-modal";
import { statusLabel, Task, TASK_STATUSES, TaskStatus } from "../types";
import { PriorityIcon, statusDotColor } from "./task-badges";
import { TaskActions } from "./task-actions";
import { TaskDate } from "./task-date";

type Board = Record<TaskStatus, Task[]>;

const POSITION_STEP = 1000;

const buildBoard = (tasks: Task[]): Board => {
    const board = Object.fromEntries(TASK_STATUSES.map((s) => [s, [] as Task[]])) as Board;
    for (const task of tasks) board[task.status].push(task);
    for (const status of TASK_STATUSES) board[status].sort((a, b) => a.position - b.position);
    return board;
};

type DragState = { taskId: string; from: TaskStatus } | null;
type DropTarget = { status: TaskStatus; index: number } | null;

export const DataKanban = ({ data, hideProject }: { data: Task[]; hideProject?: boolean }) => {
    const [board, setBoard] = useState<Board>(() => buildBoard(data));
    const [drag, setDrag] = useState<DragState>(null);
    const [dropTarget, setDropTarget] = useState<DropTarget>(null);
    const { mutate: bulkUpdate } = useBulkUpdateTasks();
    const { openModal } = useCreateTaskModal();

    // Server data wins whenever it changes (after refetch or another user's edit).
    const [prevData, setPrevData] = useState(data);
    if (prevData !== data) {
        setPrevData(data);
        setBoard(buildBoard(data));
    }

    const handleDrop = (toStatus: TaskStatus, toIndex: number) => {
        if (!drag) return;
        const { taskId, from } = drag;
        setDrag(null);
        setDropTarget(null);

        const source = [...board[from]];
        const fromIndex = source.findIndex((t) => t.id === taskId);
        if (fromIndex === -1) return;

        const [moved] = source.splice(fromIndex, 1);
        const destination = from === toStatus ? source : [...board[toStatus]];
        // Dropping below its own slot in the same column shifts the index by one.
        const insertAt = from === toStatus && toIndex > fromIndex ? toIndex - 1 : toIndex;
        if (from === toStatus && insertAt === fromIndex) return;

        destination.splice(insertAt, 0, { ...moved, status: toStatus });

        const next: Board = { ...board, [from]: source, [toStatus]: destination };

        // Re-number both touched columns and only send tasks whose status/position actually changed.
        const updates: { id: string; status: TaskStatus; position: number }[] = [];
        for (const status of new Set([from, toStatus])) {
            next[status] = next[status].map((task, i) => {
                const position = (i + 1) * POSITION_STEP;
                if (task.position !== position || task.status !== status || task.id === taskId) {
                    updates.push({ id: task.id, status, position });
                }
                return { ...task, status, position };
            });
        }

        const previous = board;
        setBoard(next);
        bulkUpdate(
            { json: { tasks: updates } },
            {
                onError: (error) => {
                    setBoard(previous);
                    toast.error(error.message);
                },
            }
        );
    };

    return (
        <div className="flex overflow-x-auto pb-2 gap-3">
            {TASK_STATUSES.map((status) => {
                const tasks = board[status];
                const isOver = dropTarget?.status === status;
                return (
                    <div
                        key={status}
                        className={cn(
                            "flex-1 min-w-[200px] rounded-md bg-neutral-100 p-1.5 transition",
                            isOver && "ring-2 ring-blue-300"
                        )}
                        onDragOver={(e) => {
                            if (!drag) return;
                            e.preventDefault();
                            // Hovering empty column space targets the end of the column.
                            if (e.target === e.currentTarget) setDropTarget({ status, index: tasks.length });
                        }}
                        onDragLeave={(e) => {
                            if (!e.currentTarget.contains(e.relatedTarget as Node)) setDropTarget(null);
                        }}
                        onDrop={(e) => {
                            e.preventDefault();
                            handleDrop(status, dropTarget?.status === status ? dropTarget.index : tasks.length);
                        }}
                    >
                        <div className="px-2 py-1.5 flex items-center justify-between">
                            <div className="flex items-center gap-x-2">
                                <span className={cn("size-2 rounded-full", statusDotColor[status])} />
                                <h4 className="text-sm font-medium">{statusLabel[status]}</h4>
                                <div className="size-5 flex items-center justify-center rounded-md bg-neutral-200 text-xs text-neutral-700 font-medium">
                                    {tasks.length}
                                </div>
                            </div>
                            <Button
                                onClick={() => openModal(status)}
                                variant="ghost"
                                size="icon-xs"
                                aria-label={`Add task to ${statusLabel[status]}`}
                            >
                                <PlusIcon className="size-4 text-neutral-500" />
                            </Button>
                        </div>
                        <div className="min-h-[200px] py-1.5 flex flex-col">
                            {tasks.map((task, index) => (
                                <div key={task.id}>
                                    {isOver && dropTarget?.index === index && <DropIndicator />}
                                    <div
                                        draggable
                                        onDragStart={(e) => {
                                            e.dataTransfer.effectAllowed = "move";
                                            e.dataTransfer.setData("text/plain", task.id);
                                            setDrag({ taskId: task.id, from: status });
                                        }}
                                        onDragEnd={() => {
                                            setDrag(null);
                                            setDropTarget(null);
                                        }}
                                        onDragOver={(e) => {
                                            if (!drag) return;
                                            e.preventDefault();
                                            e.stopPropagation();
                                            const rect = e.currentTarget.getBoundingClientRect();
                                            const after = e.clientY > rect.top + rect.height / 2;
                                            setDropTarget({ status, index: after ? index + 1 : index });
                                        }}
                                        className={cn(
                                            "mb-1.5 cursor-grab active:cursor-grabbing",
                                            drag?.taskId === task.id && "opacity-40"
                                        )}
                                    >
                                        <KanbanCard task={task} hideProject={hideProject} />
                                    </div>
                                </div>
                            ))}
                            {isOver && dropTarget?.index === tasks.length && <DropIndicator />}
                            {tasks.length === 0 && !isOver && (
                                <p className="mt-6 text-center text-xs text-neutral-400">Drop tasks here</p>
                            )}
                        </div>
                    </div>
                );
            })}
        </div>
    );
};

const DropIndicator = () => <div className="mb-1.5 h-0.5 rounded-full bg-blue-400" />;

const KanbanCard = ({ task, hideProject }: { task: Task; hideProject?: boolean }) => {
    const href = `/workspaces/${task.project.workspaceId}/tasks/${task.id}`;
    return (
        <div className="bg-white p-2.5 rounded shadow-sm space-y-3">
            <div className="flex items-start justify-between gap-x-2">
                <Link href={href} draggable={false} className="text-sm line-clamp-2 hover:underline">
                    {task.title}
                </Link>
                <TaskActions id={task.id} projectId={task.projectId} workspaceId={task.project.workspaceId}>
                    <button
                        type="button"
                        aria-label="Task actions"
                        className="rounded-sm p-0.5 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-700"
                    >
                        <MoreHorizontalIcon className="size-4 shrink-0" />
                    </button>
                </TaskActions>
            </div>
            <DottedSeparator />
            <div className="flex items-center gap-x-1.5">
                {task.assignee ? (
                    <UserAvatar
                        name={task.assignee.fullName ?? task.assignee.email}
                        imageUrl={task.assignee.profileImageUrl}
                        size="sm"
                    />
                ) : (
                    <span className="size-6 rounded-full border border-dashed border-neutral-300" title="Unassigned" />
                )}
                <div className="size-1 rounded-full bg-neutral-300" />
                <PriorityIcon priority={task.priority} />
                {task.dueDate && (
                    <>
                        <div className="size-1 rounded-full bg-neutral-300" />
                        <CalendarIcon className="size-3 text-neutral-400" />
                        <TaskDate value={task.dueDate} status={task.status} />
                    </>
                )}
                {Boolean(task._count?.comments) && (
                    <span className="ml-auto inline-flex items-center gap-0.5 text-xs text-neutral-400">
                        <MessageSquareIcon className="size-3" />
                        {task._count?.comments}
                    </span>
                )}
            </div>
            {!hideProject && (
                <div className="flex items-center gap-x-1.5">
                    <ProjectAvatar name={task.project.name} imageUrl={task.project.imageUrl} />
                    <span className="text-xs font-medium truncate">{task.project.name}</span>
                </div>
            )}
        </div>
    );
};

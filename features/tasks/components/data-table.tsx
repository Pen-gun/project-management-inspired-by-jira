"use client";

import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon, MessageSquareIcon, MoreVerticalIcon } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import { UserAvatar } from "@/components/user-avatar";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ProjectAvatar } from "@/features/projects/components/project-avatar";
import { cn } from "@/lib/utils";

import { Task, TASK_PRIORITIES, TASK_STATUSES } from "../types";
import { PriorityBadge, StatusBadge } from "./task-badges";
import { TaskActions } from "./task-actions";
import { TaskDate } from "./task-date";

type SortKey = "title" | "project" | "assignee" | "dueDate" | "status" | "priority";
type SortState = { key: SortKey; dir: "asc" | "desc" } | null;

const PAGE_SIZE = 15;

const compare = (a: Task, b: Task, key: SortKey): number => {
    switch (key) {
        case "title":
            return a.title.localeCompare(b.title);
        case "project":
            return a.project.name.localeCompare(b.project.name);
        case "assignee":
            return (a.assignee?.fullName ?? a.assignee?.email ?? "~").localeCompare(
                b.assignee?.fullName ?? b.assignee?.email ?? "~"
            );
        case "dueDate":
            // Tasks without a due date sink to the bottom.
            return (a.dueDate ? Date.parse(a.dueDate) : Infinity) - (b.dueDate ? Date.parse(b.dueDate) : Infinity);
        case "status":
            return TASK_STATUSES.indexOf(a.status) - TASK_STATUSES.indexOf(b.status);
        case "priority":
            return TASK_PRIORITIES.indexOf(a.priority) - TASK_PRIORITIES.indexOf(b.priority);
    }
};

const SortHeader = ({
    label,
    sortKey,
    sort,
    onToggle,
}: {
    label: string;
    sortKey: SortKey;
    sort: SortState;
    onToggle: (key: SortKey) => void;
}) => {
    const Icon = sort?.key !== sortKey ? ArrowUpDownIcon : sort.dir === "asc" ? ArrowUpIcon : ArrowDownIcon;
    return (
        <TableHead>
            <button
                type="button"
                onClick={() => onToggle(sortKey)}
                className="inline-flex items-center gap-1 font-medium hover:text-primary transition"
            >
                {label}
                <Icon className={cn("size-3.5", sort?.key !== sortKey && "text-neutral-400")} />
            </button>
        </TableHead>
    );
};

export const DataTable = ({ data, hideProject }: { data: Task[]; hideProject?: boolean }) => {
    const [sort, setSort] = useState<SortState>(null);
    const [page, setPage] = useState(0);

    const sorted = useMemo(() => {
        if (!sort) return data;
        const copy = [...data].sort((a, b) => compare(a, b, sort.key));
        return sort.dir === "desc" ? copy.reverse() : copy;
    }, [data, sort]);

    const pageCount = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
    const currentPage = Math.min(page, pageCount - 1);
    const rows = sorted.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);

    const toggleSort = (key: SortKey) =>
        setSort((prev) => (prev?.key !== key ? { key, dir: "asc" } : prev.dir === "asc" ? { key, dir: "desc" } : null));

    return (
        <div>
            <div className="rounded-md border">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <SortHeader label="Task" sortKey="title" sort={sort} onToggle={toggleSort} />
                            {!hideProject && <SortHeader label="Project" sortKey="project" sort={sort} onToggle={toggleSort} />}
                            <SortHeader label="Assignee" sortKey="assignee" sort={sort} onToggle={toggleSort} />
                            <SortHeader label="Due Date" sortKey="dueDate" sort={sort} onToggle={toggleSort} />
                            <SortHeader label="Status" sortKey="status" sort={sort} onToggle={toggleSort} />
                            <SortHeader label="Priority" sortKey="priority" sort={sort} onToggle={toggleSort} />
                            <TableHead className="w-10" />
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {rows.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={7} className="h-24 text-center text-sm text-muted-foreground">
                                    No tasks found.
                                </TableCell>
                            </TableRow>
                        )}
                        {rows.map((task) => (
                            <TableRow key={task.id}>
                                <TableCell className="max-w-[280px]">
                                    <Link
                                        href={`/workspaces/${task.project.workspaceId}/tasks/${task.id}`}
                                        className="flex items-center gap-2 font-medium hover:underline"
                                    >
                                        <span className="truncate">{task.title}</span>
                                        {Boolean(task._count?.comments) && (
                                            <span className="inline-flex shrink-0 items-center gap-0.5 text-xs text-neutral-400">
                                                <MessageSquareIcon className="size-3" />
                                                {task._count?.comments}
                                            </span>
                                        )}
                                    </Link>
                                </TableCell>
                                {!hideProject && (
                                    <TableCell>
                                        <div className="flex items-center gap-2 text-sm">
                                            <ProjectAvatar name={task.project.name} imageUrl={task.project.imageUrl} />
                                            <span className="truncate max-w-[140px]">{task.project.name}</span>
                                        </div>
                                    </TableCell>
                                )}
                                <TableCell>
                                    {task.assignee ? (
                                        <div className="flex items-center gap-2 text-sm">
                                            <UserAvatar
                                                name={task.assignee.fullName ?? task.assignee.email}
                                                imageUrl={task.assignee.profileImageUrl}
                                                size="sm"
                                            />
                                            <span className="truncate max-w-[140px]">
                                                {task.assignee.fullName ?? task.assignee.email}
                                            </span>
                                        </div>
                                    ) : (
                                        <span className="text-xs text-muted-foreground">Unassigned</span>
                                    )}
                                </TableCell>
                                <TableCell>
                                    <TaskDate value={task.dueDate} status={task.status} />
                                </TableCell>
                                <TableCell>
                                    <StatusBadge status={task.status} />
                                </TableCell>
                                <TableCell>
                                    <PriorityBadge priority={task.priority} />
                                </TableCell>
                                <TableCell>
                                    <TaskActions
                                        id={task.id}
                                        projectId={task.projectId}
                                        workspaceId={task.project.workspaceId}
                                    >
                                        <Button variant="ghost" size="icon-sm" aria-label="Task actions">
                                            <MoreVerticalIcon className="size-4" />
                                        </Button>
                                    </TaskActions>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
            <div className="flex items-center justify-between py-4">
                <p className="text-xs text-muted-foreground">
                    {sorted.length} task{sorted.length === 1 ? "" : "s"}
                </p>
                <div className="flex items-center gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPage(currentPage - 1)}
                        disabled={currentPage === 0}
                    >
                        Previous
                    </Button>
                    <span className="text-xs text-muted-foreground">
                        {currentPage + 1} / {pageCount}
                    </span>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPage(currentPage + 1)}
                        disabled={currentPage >= pageCount - 1}
                    >
                        Next
                    </Button>
                </div>
            </div>
        </div>
    );
};

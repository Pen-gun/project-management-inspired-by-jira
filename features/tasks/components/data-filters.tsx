"use client";

import { FolderIcon, ListChecksIcon, SearchIcon, SignalIcon, UserIcon, XIcon } from "lucide-react";
import { useEffect, useState } from "react";

import { DatePicker } from "@/components/date-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectSeparator, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useWorkspaceId } from "@/features/workspaces/hooks/use-workspace-id";
import { cn } from "@/lib/utils";

import { useTaskFilters } from "../hooks/use-task-filters";
import { useTaskFormOptions } from "../hooks/use-task-form-options";
import { priorityLabel, statusLabel, TASK_PRIORITIES, TASK_STATUSES, TaskPriority, TaskStatus } from "../types";
import { statusDotColor } from "./task-badges";

const ALL = "__all__";

interface DataFiltersProps {
    hideProjectFilter?: boolean;
    hideAssigneeFilter?: boolean;
}

export const DataFilters = ({ hideProjectFilter, hideAssigneeFilter }: DataFiltersProps) => {
    const workspaceId = useWorkspaceId();
    const { projectOptions, memberOptions } = useTaskFormOptions(workspaceId);
    const [{ status, assigneeId, projectId, priority, dueDate, search }, setFilters] = useTaskFilters();

    // Debounce the search box so typing doesn't fire a request per keystroke.
    const [searchInput, setSearchInput] = useState(search ?? "");
    useEffect(() => {
        const handle = setTimeout(() => {
            if ((search ?? "") !== searchInput) setFilters({ search: searchInput || null });
        }, 300);
        return () => clearTimeout(handle);
    }, [searchInput, search, setFilters]);

    const hasFilters = Boolean(status || assigneeId || projectId || priority || dueDate || search);

    return (
        <div className="flex flex-col lg:flex-row lg:flex-wrap gap-2">
            <div className="relative lg:w-56">
                <SearchIcon className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-neutral-400" />
                <Input
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Search tasks"
                    className="h-8 pl-8"
                />
            </div>
            <Select
                value={status ?? ALL}
                onValueChange={(v) => setFilters({ status: v === ALL ? null : (v as TaskStatus) })}
            >
                <SelectTrigger size="sm" className="w-full lg:w-auto">
                    <div className="flex items-center pr-2">
                        <ListChecksIcon className="size-4 mr-2" />
                        <SelectValue placeholder="All statuses" />
                    </div>
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={ALL}>All statuses</SelectItem>
                    <SelectSeparator />
                    {TASK_STATUSES.map((s) => (
                        <SelectItem key={s} value={s}>
                            <span className={cn("size-2 rounded-full", statusDotColor[s])} />
                            {statusLabel[s]}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
            <Select
                value={priority ?? ALL}
                onValueChange={(v) => setFilters({ priority: v === ALL ? null : (v as TaskPriority) })}
            >
                <SelectTrigger size="sm" className="w-full lg:w-auto">
                    <div className="flex items-center pr-2">
                        <SignalIcon className="size-4 mr-2" />
                        <SelectValue placeholder="All priorities" />
                    </div>
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={ALL}>All priorities</SelectItem>
                    <SelectSeparator />
                    {TASK_PRIORITIES.map((p) => (
                        <SelectItem key={p} value={p}>
                            {priorityLabel[p]}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
            {!hideAssigneeFilter && (
                <Select
                    value={assigneeId ?? ALL}
                    onValueChange={(v) => setFilters({ assigneeId: v === ALL ? null : v })}
                >
                    <SelectTrigger size="sm" className="w-full lg:w-auto">
                        <div className="flex items-center pr-2">
                            <UserIcon className="size-4 mr-2" />
                            <SelectValue placeholder="All assignees" />
                        </div>
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value={ALL}>All assignees</SelectItem>
                        <SelectSeparator />
                        {memberOptions.map((m) => (
                            <SelectItem key={m.id} value={m.id}>
                                {m.name}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            )}
            {!hideProjectFilter && (
                <Select
                    value={projectId ?? ALL}
                    onValueChange={(v) => setFilters({ projectId: v === ALL ? null : v })}
                >
                    <SelectTrigger size="sm" className="w-full lg:w-auto">
                        <div className="flex items-center pr-2">
                            <FolderIcon className="size-4 mr-2" />
                            <SelectValue placeholder="All projects" />
                        </div>
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value={ALL}>All projects</SelectItem>
                        <SelectSeparator />
                        {projectOptions.map((p) => (
                            <SelectItem key={p.id} value={p.id}>
                                {p.name}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            )}
            <DatePicker
                className="lg:w-48 [&_button]:h-8"
                placeholder="Due date"
                value={dueDate ? new Date(dueDate) : undefined}
                onChange={(date) => setFilters({ dueDate: date ? date.toISOString() : null })}
            />
            {hasFilters && (
                <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 text-neutral-500"
                    onClick={() => {
                        setSearchInput("");
                        setFilters({
                            status: null,
                            assigneeId: null,
                            projectId: null,
                            priority: null,
                            dueDate: null,
                            search: null,
                        });
                    }}
                >
                    <XIcon className="size-4 mr-1" />
                    Reset
                </Button>
            )}
        </div>
    );
};

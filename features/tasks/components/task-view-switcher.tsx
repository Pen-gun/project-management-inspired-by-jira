"use client";

import { PlusIcon } from "lucide-react";

import { DottedSeparator } from "@/components/dotted-seperator";
import { Spinner } from "@/components/spinner";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useWorkspaceId } from "@/features/workspaces/hooks/use-workspace-id";
import { useHydrated } from "@/hooks/use-hydrated";

import { useGetTasks } from "../api/use-get-tasks";
import { useCreateTaskModal } from "../hooks/use-create-task-modal";
import { TaskView, useTaskFilters, useTaskView } from "../hooks/use-task-filters";
import { DataCalendar } from "./data-calendar";
import { DataFilters } from "./data-filters";
import { DataKanban } from "./data-kanban";
import { DataTable } from "./data-table";

interface TaskViewSwitcherProps {
    /** Lock the board to one project (project page). */
    projectId?: string;
    /** Lock the board to the current user (My Tasks page). */
    onlyMine?: boolean;
}

export const TaskViewSwitcher = ({ projectId, onlyMine }: TaskViewSwitcherProps) => {
    const workspaceId = useWorkspaceId();
    const hydrated = useHydrated();
    const [{ "task-view": view }, setView] = useTaskView();
    const [filters] = useTaskFilters();
    const { openModal } = useCreateTaskModal();

    const { data: tasks = [], isPending, isError, error } = useGetTasks({
        workspaceId,
        projectId: projectId ?? filters.projectId,
        assigneeId: onlyMine ? "me" : filters.assigneeId,
        status: filters.status,
        priority: filters.priority,
        search: filters.search,
        dueDate: filters.dueDate,
    });

    return (
        <Tabs
            value={view}
            onValueChange={(v) => setView({ "task-view": v as TaskView })}
            className="flex-1 w-full rounded-lg border"
        >
            <div className="h-full flex flex-col overflow-auto p-4">
                <div className="flex flex-col gap-y-2 lg:flex-row justify-between items-center">
                    <TabsList className="w-full lg:w-auto">
                        <TabsTrigger className="h-8 w-full lg:w-auto" value="table">
                            Table
                        </TabsTrigger>
                        <TabsTrigger className="h-8 w-full lg:w-auto" value="kanban">
                            Kanban
                        </TabsTrigger>
                        <TabsTrigger className="h-8 w-full lg:w-auto" value="calendar">
                            Calendar
                        </TabsTrigger>
                    </TabsList>
                    <Button size="sm" className="w-full lg:w-auto" onClick={() => openModal()}>
                        <PlusIcon className="size-4 mr-1" />
                        New
                    </Button>
                </div>
                <DottedSeparator className="my-4" />
                {hydrated && <DataFilters hideProjectFilter={Boolean(projectId)} hideAssigneeFilter={onlyMine} />}
                <DottedSeparator className="my-4" />
                {!hydrated || isPending ? (
                    <div className="w-full border rounded-lg h-[200px] flex flex-col items-center justify-center">
                        <Spinner />
                    </div>
                ) : isError ? (
                    <div className="w-full border rounded-lg h-[200px] flex items-center justify-center text-sm text-destructive">
                        {error instanceof Error ? error.message : "Failed to load tasks"}
                    </div>
                ) : (
                    <>
                        <TabsContent value="table" className="mt-0">
                            <DataTable data={tasks} hideProject={Boolean(projectId)} />
                        </TabsContent>
                        <TabsContent value="kanban" className="mt-0">
                            <DataKanban data={tasks} hideProject={Boolean(projectId)} />
                        </TabsContent>
                        <TabsContent value="calendar" className="mt-0 h-full pb-4">
                            <DataCalendar data={tasks} />
                        </TabsContent>
                    </>
                )}
            </div>
        </Tabs>
    );
};

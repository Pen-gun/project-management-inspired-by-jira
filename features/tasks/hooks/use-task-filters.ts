import { parseAsString, parseAsStringEnum, useQueryStates } from "nuqs";

import { TaskPriority, TaskStatus } from "../types";

export const TASK_VIEWS = ["table", "kanban", "calendar"] as const;
export type TaskView = (typeof TASK_VIEWS)[number];

/** Filters live in the URL so a filtered board can be shared or bookmarked. */
export const useTaskFilters = () => {
    return useQueryStates(
        {
            projectId: parseAsString,
            assigneeId: parseAsString,
            status: parseAsStringEnum<TaskStatus>(Object.values(TaskStatus)),
            priority: parseAsStringEnum<TaskPriority>(Object.values(TaskPriority)),
            search: parseAsString,
            dueDate: parseAsString,
        },
        { clearOnDefault: true }
    );
};

export const useTaskView = () => {
    return useQueryStates(
        { "task-view": parseAsStringEnum<TaskView>([...TASK_VIEWS]).withDefault("table") },
        { clearOnDefault: true }
    );
};

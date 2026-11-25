"use client";

import {
    addMonths,
    eachDayOfInterval,
    endOfMonth,
    endOfWeek,
    format,
    isSameDay,
    isSameMonth,
    startOfMonth,
    startOfWeek,
    subMonths,
} from "date-fns";
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { Task, TaskStatus } from "../types";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MAX_PER_DAY = 3;

const eventColor: Record<TaskStatus, string> = {
    [TaskStatus.BACKLOG]: "border-l-pink-400",
    [TaskStatus.TODO]: "border-l-red-400",
    [TaskStatus.IN_PROGRESS]: "border-l-yellow-400",
    [TaskStatus.IN_REVIEW]: "border-l-blue-400",
    [TaskStatus.DONE]: "border-l-emerald-400",
};

export const DataCalendar = ({ data }: { data: Task[] }) => {
    const [month, setMonth] = useState(() => new Date());

    const days = useMemo(
        () =>
            eachDayOfInterval({
                start: startOfWeek(startOfMonth(month)),
                end: endOfWeek(endOfMonth(month)),
            }),
        [month]
    );

    const tasksByDay = useMemo(() => {
        const map = new Map<string, Task[]>();
        for (const task of data) {
            if (!task.dueDate) continue;
            const key = format(new Date(task.dueDate), "yyyy-MM-dd");
            map.set(key, [...(map.get(key) ?? []), task]);
        }
        return map;
    }, [data]);

    const withoutDueDate = data.filter((t) => !t.dueDate).length;
    const today = new Date();

    return (
        <div className="flex flex-col gap-y-3">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-x-2">
                    <Button variant="secondary" size="icon-sm" onClick={() => setMonth(subMonths(month, 1))} aria-label="Previous month">
                        <ChevronLeftIcon className="size-4" />
                    </Button>
                    <div className="flex items-center gap-x-2 text-sm font-semibold min-w-[150px] justify-center">
                        <CalendarIcon className="size-4" />
                        {format(month, "MMMM yyyy")}
                    </div>
                    <Button variant="secondary" size="icon-sm" onClick={() => setMonth(addMonths(month, 1))} aria-label="Next month">
                        <ChevronRightIcon className="size-4" />
                    </Button>
                </div>
                <div className="flex items-center gap-x-3">
                    {withoutDueDate > 0 && (
                        <span className="hidden sm:inline text-xs text-muted-foreground">
                            {withoutDueDate} task{withoutDueDate === 1 ? "" : "s"} without a due date
                        </span>
                    )}
                    <Button variant="outline" size="sm" onClick={() => setMonth(new Date())}>
                        Today
                    </Button>
                </div>
            </div>
            <div className="overflow-x-auto">
                <div className="min-w-[700px] rounded-md border">
                    <div className="grid grid-cols-7 border-b bg-neutral-100">
                        {WEEKDAYS.map((d) => (
                            <div key={d} className="px-2 py-1.5 text-xs font-medium text-neutral-500">
                                {d}
                            </div>
                        ))}
                    </div>
                    <div className="grid grid-cols-7">
                        {days.map((day) => {
                            const key = format(day, "yyyy-MM-dd");
                            const tasks = tasksByDay.get(key) ?? [];
                            const inMonth = isSameMonth(day, month);
                            const isToday = isSameDay(day, today);
                            return (
                                <div
                                    key={key}
                                    className={cn(
                                        "min-h-[110px] border-b border-r p-1.5 [&:nth-child(7n)]:border-r-0",
                                        !inMonth && "bg-neutral-50"
                                    )}
                                >
                                    <div
                                        className={cn(
                                            "mb-1 flex size-6 items-center justify-center rounded-full text-xs",
                                            !inMonth && "text-neutral-400",
                                            isToday && "bg-primary text-primary-foreground font-semibold"
                                        )}
                                    >
                                        {format(day, "d")}
                                    </div>
                                    <div className="flex flex-col gap-1">
                                        {tasks.slice(0, MAX_PER_DAY).map((task) => (
                                            <Link
                                                key={task.id}
                                                href={`/workspaces/${task.project.workspaceId}/tasks/${task.id}`}
                                                title={task.title}
                                                className={cn(
                                                    "truncate rounded-sm border border-l-4 bg-white px-1.5 py-0.5 text-xs hover:opacity-75 transition",
                                                    eventColor[task.status],
                                                    task.status === TaskStatus.DONE && "line-through text-neutral-400"
                                                )}
                                            >
                                                {task.title}
                                            </Link>
                                        ))}
                                        {tasks.length > MAX_PER_DAY && (
                                            <span className="px-1 text-[11px] text-muted-foreground">
                                                +{tasks.length - MAX_PER_DAY} more
                                            </span>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
};

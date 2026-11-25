import { differenceInCalendarDays, format } from "date-fns";

import { cn } from "@/lib/utils";

import { TaskStatus } from "../types";

interface TaskDateProps {
    value: string | null;
    status?: TaskStatus;
    className?: string;
}

/** Due date that turns orange when close and red when overdue (unless the task is done). */
export const TaskDate = ({ value, status, className }: TaskDateProps) => {
    if (!value) {
        return <span className={cn("text-xs text-muted-foreground", className)}>—</span>;
    }

    const date = new Date(value);
    const daysLeft = differenceInCalendarDays(date, new Date());
    const isDone = status === TaskStatus.DONE;

    const tone = isDone
        ? "text-muted-foreground"
        : daysLeft < 0
          ? "text-red-600 font-medium"
          : daysLeft <= 3
            ? "text-orange-600"
            : "text-neutral-600";

    return (
        <span className={cn("text-xs whitespace-nowrap", tone, className)} title={format(date, "PPPP")}>
            {format(date, "MMM d, yyyy")}
        </span>
    );
};

import { ArrowDownIcon, ArrowRightIcon, ArrowUpIcon, ChevronsUpIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

import { priorityLabel, statusLabel, TaskPriority, TaskStatus } from "../types";

export const statusDotColor: Record<TaskStatus, string> = {
    [TaskStatus.BACKLOG]: "bg-pink-400",
    [TaskStatus.TODO]: "bg-red-400",
    [TaskStatus.IN_PROGRESS]: "bg-yellow-400",
    [TaskStatus.IN_REVIEW]: "bg-blue-400",
    [TaskStatus.DONE]: "bg-emerald-400",
};

const statusBadgeColor: Record<TaskStatus, string> = {
    [TaskStatus.BACKLOG]: "bg-pink-50 text-pink-700 border-pink-200",
    [TaskStatus.TODO]: "bg-red-50 text-red-700 border-red-200",
    [TaskStatus.IN_PROGRESS]: "bg-yellow-50 text-yellow-800 border-yellow-200",
    [TaskStatus.IN_REVIEW]: "bg-blue-50 text-blue-700 border-blue-200",
    [TaskStatus.DONE]: "bg-emerald-50 text-emerald-700 border-emerald-200",
};

export const StatusBadge = ({ status, className }: { status: TaskStatus; className?: string }) => (
    <Badge variant="outline" className={cn(statusBadgeColor[status], className)}>
        <span className={cn("size-1.5 rounded-full", statusDotColor[status])} />
        {statusLabel[status]}
    </Badge>
);

const priorityConfig: Record<TaskPriority, { icon: typeof ArrowUpIcon; className: string }> = {
    [TaskPriority.LOW]: { icon: ArrowDownIcon, className: "text-neutral-500" },
    [TaskPriority.MEDIUM]: { icon: ArrowRightIcon, className: "text-blue-600" },
    [TaskPriority.HIGH]: { icon: ArrowUpIcon, className: "text-orange-600" },
    [TaskPriority.URGENT]: { icon: ChevronsUpIcon, className: "text-red-600" },
};

export const PriorityIcon = ({ priority, className }: { priority: TaskPriority; className?: string }) => {
    const { icon: Icon, className: color } = priorityConfig[priority];
    return <Icon className={cn("size-3.5", color, className)} aria-label={`${priorityLabel[priority]} priority`} />;
};

export const PriorityBadge = ({ priority, className }: { priority: TaskPriority; className?: string }) => (
    <span className={cn("inline-flex items-center gap-1 text-xs font-medium text-neutral-600", className)}>
        <PriorityIcon priority={priority} />
        {priorityLabel[priority]}
    </span>
);

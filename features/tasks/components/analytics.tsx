"use client";

import { AlertTriangleIcon, CheckCircle2Icon, CircleDashedIcon, ListTodoIcon, UserCheckIcon } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useHydrated } from "@/hooks/use-hydrated";

import { useGetTaskAnalytics } from "../api/use-get-task-analytics";
import { statusLabel, TASK_STATUSES } from "../types";
import { statusDotColor } from "./task-badges";

interface AnalyticsProps {
    workspaceId: string;
    projectId?: string;
}

export const Analytics = ({ workspaceId, projectId }: AnalyticsProps) => {
    const hydrated = useHydrated();
    const { data, isPending } = useGetTaskAnalytics({ workspaceId, projectId });

    if (!hydrated || isPending || !data) {
        return <Skeleton className="h-[132px] w-full rounded-lg" />;
    }

    const cards = [
        { title: "Total Tasks", value: data.total, icon: ListTodoIcon, tone: "text-neutral-700" },
        { title: "Assigned To Me", value: data.assignedToMe, icon: UserCheckIcon, tone: "text-blue-600" },
        { title: "Completed", value: data.completed, icon: CheckCircle2Icon, tone: "text-emerald-600" },
        { title: "Incomplete", value: data.incomplete, icon: CircleDashedIcon, tone: "text-yellow-600" },
        { title: "Overdue", value: data.overdue, icon: AlertTriangleIcon, tone: "text-red-600" },
    ];

    const completion = data.total === 0 ? 0 : Math.round((data.completed / data.total) * 100);

    return (
        <div className="flex flex-col gap-y-3 w-full">
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                {cards.map((card) => (
                    <div key={card.title} className="rounded-lg border p-4 flex flex-col gap-y-2">
                        <div className="flex items-center gap-x-2 text-xs font-medium text-neutral-500">
                            <card.icon className={cn("size-4", card.tone)} />
                            <span className="truncate">{card.title}</span>
                        </div>
                        <p className="text-2xl font-semibold">{card.value}</p>
                    </div>
                ))}
            </div>
            <div className="rounded-lg border p-4 flex flex-col gap-y-2">
                <div className="flex items-center justify-between text-xs text-neutral-500">
                    <span className="font-medium">Progress</span>
                    <span>{completion}% complete</span>
                </div>
                {/* Stacked bar: one segment per status, widths proportional to task count. */}
                <div className="flex h-2 w-full overflow-hidden rounded-full bg-neutral-100">
                    {data.total > 0 &&
                        TASK_STATUSES.map((status) => {
                            const count = data.byStatus[status] ?? 0;
                            if (count === 0) return null;
                            return (
                                <div
                                    key={status}
                                    className={cn("h-full", statusDotColor[status])}
                                    style={{ width: `${(count / data.total) * 100}%` }}
                                    title={`${statusLabel[status]}: ${count}`}
                                />
                            );
                        })}
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1">
                    {TASK_STATUSES.map((status) => (
                        <span key={status} className="inline-flex items-center gap-1.5 text-xs text-neutral-600">
                            <span className={cn("size-2 rounded-full", statusDotColor[status])} />
                            {statusLabel[status]}
                            <span className="text-neutral-400">{data.byStatus[status] ?? 0}</span>
                        </span>
                    ))}
                </div>
            </div>
        </div>
    );
};

"use client";

import { ArrowRightIcon, CalendarIcon, PlusIcon, SettingsIcon } from "lucide-react";
import Link from "next/link";

import { DottedSeparator } from "@/components/dotted-seperator";
import { UserAvatar } from "@/components/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetMembers } from "@/features/members/api/use-get-members";
import { useGetProjects } from "@/features/projects/api/use-get-projects";
import { ProjectAvatar } from "@/features/projects/components/project-avatar";
import { useCreateProjectModal } from "@/features/projects/hooks/use-create-project-modal";
import { useGetTasks } from "@/features/tasks/api/use-get-tasks";
import { Analytics } from "@/features/tasks/components/analytics";
import { PriorityIcon, StatusBadge } from "@/features/tasks/components/task-badges";
import { TaskDate } from "@/features/tasks/components/task-date";
import { useCreateTaskModal } from "@/features/tasks/hooks/use-create-task-modal";
import { TaskStatus, type Task } from "@/features/tasks/types";
import { useHydrated } from "@/hooks/use-hydrated";

const PREVIEW_LIMIT = 6;

/** Open tasks first, soonest due date first; undated tasks after dated ones. */
const byUrgency = (a: Task, b: Task) => {
    const aDone = a.status === TaskStatus.DONE ? 1 : 0;
    const bDone = b.status === TaskStatus.DONE ? 1 : 0;
    if (aDone !== bDone) return aDone - bDone;
    const aDue = a.dueDate ? Date.parse(a.dueDate) : Infinity;
    const bDue = b.dueDate ? Date.parse(b.dueDate) : Infinity;
    return aDue - bDue;
};

export const WorkspaceHome = ({ workspaceId }: { workspaceId: string }) => {
    const hydrated = useHydrated();
    if (!hydrated) {
        return (
            <div className="h-full flex flex-col gap-y-4">
                <Skeleton className="h-[132px] w-full rounded-lg" />
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                    <Skeleton className="h-[320px] w-full rounded-lg" />
                    <Skeleton className="h-[320px] w-full rounded-lg" />
                </div>
            </div>
        );
    }

    return (
        <div className="h-full flex flex-col gap-y-4">
            <Analytics workspaceId={workspaceId} />
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                <MyTaskList workspaceId={workspaceId} />
                <ProjectList workspaceId={workspaceId} />
                <MemberList workspaceId={workspaceId} />
            </div>
        </div>
    );
};

const SectionHeader = ({ title, count, action }: { title: string; count?: number; action?: React.ReactNode }) => (
    <div className="flex items-center justify-between">
        <p className="text-lg font-semibold">
            {title}
            {typeof count === "number" && <span className="ml-1 text-neutral-400 font-normal">({count})</span>}
        </p>
        {action}
    </div>
);

const MyTaskList = ({ workspaceId }: { workspaceId: string }) => {
    const { data: tasks, isPending } = useGetTasks({ workspaceId, assigneeId: "me" });
    const { openModal } = useCreateTaskModal();

    const open = (tasks ?? []).filter((t) => t.status !== TaskStatus.DONE);
    const preview = [...open].sort(byUrgency).slice(0, PREVIEW_LIMIT);

    return (
        <div className="flex flex-col gap-y-4 col-span-1">
            <div className="bg-muted rounded-lg p-4">
                <SectionHeader
                    title="My Open Tasks"
                    count={open.length}
                    action={
                        <Button variant="secondary" size="icon-sm" onClick={() => openModal()} aria-label="Create task">
                            <PlusIcon className="size-4 text-neutral-500" />
                        </Button>
                    }
                />
                <DottedSeparator className="my-4" />
                <ul className="flex flex-col gap-y-3">
                    {isPending &&
                        Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-16 w-full bg-white" />)}
                    {preview.map((task) => (
                        <li key={task.id}>
                            <Link href={`/workspaces/${workspaceId}/tasks/${task.id}`}>
                                <Card className="shadow-none rounded-lg hover:opacity-75 transition py-0">
                                    <CardContent className="p-4 flex flex-col gap-y-1.5">
                                        <div className="flex items-center gap-x-2">
                                            <PriorityIcon priority={task.priority} />
                                            <p className="text-sm font-medium truncate">{task.title}</p>
                                        </div>
                                        <div className="flex items-center gap-x-2">
                                            <p className="text-xs text-neutral-500 truncate">{task.project.name}</p>
                                            <div className="size-1 rounded-full bg-neutral-300" />
                                            <StatusBadge status={task.status} />
                                            {task.dueDate && (
                                                <>
                                                    <div className="size-1 rounded-full bg-neutral-300" />
                                                    <CalendarIcon className="size-3 text-neutral-400" />
                                                    <TaskDate value={task.dueDate} status={task.status} />
                                                </>
                                            )}
                                        </div>
                                    </CardContent>
                                </Card>
                            </Link>
                        </li>
                    ))}
                    {!isPending && preview.length === 0 && (
                        <li className="text-sm text-muted-foreground text-center py-4">
                            Nothing assigned to you. Nice.
                        </li>
                    )}
                </ul>
                <Button variant="secondary" className="mt-4 w-full" asChild>
                    <Link href={`/workspaces/${workspaceId}/tasks`}>
                        Show All
                        <ArrowRightIcon className="size-4 ml-1" />
                    </Link>
                </Button>
            </div>
        </div>
    );
};

const ProjectList = ({ workspaceId }: { workspaceId: string }) => {
    const { data: projects, isPending } = useGetProjects({ workspaceId });
    const { openModal } = useCreateProjectModal();

    return (
        <div className="flex flex-col gap-y-4 col-span-1">
            <div className="bg-white border rounded-lg p-4">
                <SectionHeader
                    title="Projects"
                    count={projects?.length}
                    action={
                        <Button variant="secondary" size="icon-sm" onClick={openModal} aria-label="Create project">
                            <PlusIcon className="size-4 text-neutral-500" />
                        </Button>
                    }
                />
                <DottedSeparator className="my-4" />
                <ul className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                    {isPending &&
                        Array.from({ length: 2 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}
                    {projects?.map((project) => (
                        <li key={project.id}>
                            <Link href={`/workspaces/${workspaceId}/projects/${project.id}`}>
                                <Card className="shadow-none rounded-lg hover:opacity-75 transition py-0">
                                    <CardContent className="p-4 flex items-center gap-x-2.5">
                                        <ProjectAvatar name={project.name} imageUrl={project.imageUrl} />
                                        <div className="min-w-0">
                                            <p className="text-sm font-medium truncate">{project.name}</p>
                                            {project.description && (
                                                <p className="text-xs text-muted-foreground truncate">
                                                    {project.description}
                                                </p>
                                            )}
                                        </div>
                                    </CardContent>
                                </Card>
                            </Link>
                        </li>
                    ))}
                    {!isPending && (projects?.length ?? 0) === 0 && (
                        <li className="text-sm text-muted-foreground text-center py-4 lg:col-span-2">
                            No projects yet. Create one to start tracking tasks.
                        </li>
                    )}
                </ul>
            </div>
        </div>
    );
};

const MemberList = ({ workspaceId }: { workspaceId: string }) => {
    const { data, isPending } = useGetMembers({ workspaceId });
    const members = data?.data.member ?? [];

    return (
        <div className="flex flex-col gap-y-4 col-span-1 xl:col-span-2">
            <div className="bg-white border rounded-lg p-4">
                <SectionHeader
                    title="Members"
                    count={members.length}
                    action={
                        <Button asChild variant="secondary" size="icon-sm" aria-label="Manage members">
                            <Link href={`/workspaces/${workspaceId}/members`}>
                                <SettingsIcon className="size-4 text-neutral-500" />
                            </Link>
                        </Button>
                    }
                />
                <DottedSeparator className="my-4" />
                <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-3">
                    {isPending &&
                        Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}
                    {members.map((member) => (
                        <li key={member.id}>
                            <Card className="shadow-none rounded-lg py-0">
                                <CardContent className="p-3 flex items-center gap-x-2.5">
                                    <UserAvatar name={member.fullName ?? member.email} imageUrl={member.profileImageUrl} />
                                    <div className="min-w-0 flex-1">
                                        <p className="text-sm font-medium truncate">{member.fullName ?? member.email}</p>
                                        <p className="text-xs text-muted-foreground truncate">{member.email}</p>
                                    </div>
                                    <Badge variant={member.role === "ADMIN" ? "default" : "secondary"}>{member.role}</Badge>
                                </CardContent>
                            </Card>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
};

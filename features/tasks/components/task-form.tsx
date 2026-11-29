"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";

import { DatePicker } from "@/components/date-picker";
import { DottedSeparator } from "@/components/dotted-seperator";
import { UserAvatar } from "@/components/user-avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ProjectAvatar } from "@/features/projects/components/project-avatar";
import { cn } from "@/lib/utils";

import { taskFormSchema, type TaskFormValues } from "../schemas";
import { priorityLabel, statusLabel, TASK_PRIORITIES, TASK_STATUSES, TaskPriority, TaskStatus } from "../types";
import { PriorityIcon, statusDotColor } from "./task-badges";

const UNASSIGNED = "__unassigned__";

export interface TaskFormOption {
    id: string;
    name: string;
    imageUrl?: string | null;
}

interface TaskFormProps {
    title: string;
    submitLabel: string;
    pendingLabel: string;
    isPending: boolean;
    defaultValues?: Partial<TaskFormValues>;
    projectOptions: TaskFormOption[];
    memberOptions: TaskFormOption[];
    onSubmit: (values: TaskFormValues) => void;
    onCancel?: () => void;
}

export const TaskForm = ({
    title,
    submitLabel,
    pendingLabel,
    isPending,
    defaultValues,
    projectOptions,
    memberOptions,
    onSubmit,
    onCancel,
}: TaskFormProps) => {
    const form = useForm<TaskFormValues>({
        resolver: zodResolver(taskFormSchema),
        defaultValues: {
            title: "",
            description: "",
            status: TaskStatus.TODO,
            priority: TaskPriority.MEDIUM,
            projectId: "",
            assigneeId: undefined,
            dueDate: undefined,
            ...defaultValues,
        },
    });

    return (
        <Card className="w-full h-full border-none shadow-none">
            <CardHeader className="flex p-7">
                <CardTitle className="text-xl font-bold">{title}</CardTitle>
            </CardHeader>
            <div className="px-7">
                <DottedSeparator />
            </div>
            <CardContent className="p-7">
                <form onSubmit={form.handleSubmit(onSubmit)} className="w-full">
                    <FieldGroup>
                        <Controller
                            name="title"
                            control={form.control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel>Task Title</FieldLabel>
                                    <Input
                                        {...field}
                                        aria-invalid={fieldState.invalid}
                                        placeholder="What needs to be done?"
                                        autoComplete="off"
                                    />
                                    {fieldState.error && <FieldError>{fieldState.error.message}</FieldError>}
                                </Field>
                            )}
                        />
                        <Controller
                            name="description"
                            control={form.control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel>Description</FieldLabel>
                                    <Textarea
                                        {...field}
                                        value={field.value ?? ""}
                                        aria-invalid={fieldState.invalid}
                                        placeholder="Add more detail (optional)"
                                        rows={3}
                                    />
                                    {fieldState.error && <FieldError>{fieldState.error.message}</FieldError>}
                                </Field>
                            )}
                        />
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <Controller
                                name="status"
                                control={form.control}
                                render={({ field, fieldState }) => (
                                    <Field data-invalid={fieldState.invalid}>
                                        <FieldLabel>Status</FieldLabel>
                                        <Select value={field.value} onValueChange={field.onChange}>
                                            <SelectTrigger className="w-full" aria-invalid={fieldState.invalid}>
                                                <SelectValue placeholder="Select status" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {TASK_STATUSES.map((status) => (
                                                    <SelectItem key={status} value={status}>
                                                        <span className={cn("size-2 rounded-full", statusDotColor[status])} />
                                                        {statusLabel[status]}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        {fieldState.error && <FieldError>{fieldState.error.message}</FieldError>}
                                    </Field>
                                )}
                            />
                            <Controller
                                name="priority"
                                control={form.control}
                                render={({ field, fieldState }) => (
                                    <Field data-invalid={fieldState.invalid}>
                                        <FieldLabel>Priority</FieldLabel>
                                        <Select value={field.value} onValueChange={field.onChange}>
                                            <SelectTrigger className="w-full" aria-invalid={fieldState.invalid}>
                                                <SelectValue placeholder="Select priority" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {TASK_PRIORITIES.map((priority) => (
                                                    <SelectItem key={priority} value={priority}>
                                                        <PriorityIcon priority={priority} />
                                                        {priorityLabel[priority]}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        {fieldState.error && <FieldError>{fieldState.error.message}</FieldError>}
                                    </Field>
                                )}
                            />
                            <Controller
                                name="projectId"
                                control={form.control}
                                render={({ field, fieldState }) => (
                                    <Field data-invalid={fieldState.invalid}>
                                        <FieldLabel>Project</FieldLabel>
                                        <Select value={field.value || undefined} onValueChange={field.onChange}>
                                            <SelectTrigger className="w-full" aria-invalid={fieldState.invalid}>
                                                <SelectValue placeholder="Select project" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {projectOptions.map((project) => (
                                                    <SelectItem key={project.id} value={project.id}>
                                                        <ProjectAvatar name={project.name} imageUrl={project.imageUrl} />
                                                        <span className="truncate">{project.name}</span>
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        {fieldState.error && <FieldError>{fieldState.error.message}</FieldError>}
                                    </Field>
                                )}
                            />
                            <Controller
                                name="assigneeId"
                                control={form.control}
                                render={({ field, fieldState }) => (
                                    <Field data-invalid={fieldState.invalid}>
                                        <FieldLabel>Assignee</FieldLabel>
                                        <Select
                                            value={field.value || UNASSIGNED}
                                            onValueChange={(v) => field.onChange(v === UNASSIGNED ? undefined : v)}
                                        >
                                            <SelectTrigger className="w-full" aria-invalid={fieldState.invalid}>
                                                <SelectValue placeholder="Select assignee" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value={UNASSIGNED}>
                                                    <span className="text-muted-foreground">Unassigned</span>
                                                </SelectItem>
                                                {memberOptions.map((member) => (
                                                    <SelectItem key={member.id} value={member.id}>
                                                        <UserAvatar name={member.name} imageUrl={member.imageUrl} size="sm" />
                                                        <span className="truncate">{member.name}</span>
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        {fieldState.error && <FieldError>{fieldState.error.message}</FieldError>}
                                    </Field>
                                )}
                            />
                        </div>
                        <Controller
                            name="dueDate"
                            control={form.control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel>Due Date</FieldLabel>
                                    <DatePicker value={field.value} onChange={field.onChange} placeholder="No due date" />
                                    {fieldState.error && <FieldError>{fieldState.error.message}</FieldError>}
                                </Field>
                            )}
                        />
                    </FieldGroup>
                    <DottedSeparator className="my-6" />
                    <div className="flex justify-between">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onCancel}
                            disabled={isPending}
                            className={cn(!onCancel && "invisible")}
                        >
                            Cancel
                        </Button>
                        <Button type="submit" className="mr-3" disabled={isPending}>
                            {isPending ? pendingLabel : submitLabel}
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
};

import { z } from "zod";
import { TaskPriority, TaskStatus } from "./types";

// Empty strings from <Select>/<Input> are normalised to null so "unassigned"/"no due date" work.
const optionalId = z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (v ? v : null));

const optionalDate = z
    .union([z.string(), z.date()])
    .optional()
    .nullable()
    .transform((v, ctx) => {
        if (v === undefined) return undefined;
        if (v === null || v === "") return null;
        const d = v instanceof Date ? v : new Date(v);
        if (Number.isNaN(d.getTime())) {
            ctx.addIssue({ code: "custom", message: "Invalid date" });
            return z.NEVER;
        }
        return d;
    });

export const createTaskSchema = z.object({
    title: z.string().trim().min(1, "Title is required").max(200, "Title is too long"),
    description: z.string().max(10000, "Description is too long").optional().nullable(),
    status: z.enum(TaskStatus, { error: "Status is required" }),
    priority: z.enum(TaskPriority).default(TaskPriority.MEDIUM),
    workspaceId: z.string().min(1, "Workspace ID is required"),
    projectId: z.string().min(1, "Project is required"),
    assigneeId: optionalId,
    dueDate: optionalDate,
});

export const updateTaskSchema = createTaskSchema
    .omit({ workspaceId: true })
    .partial();

export const bulkUpdateTasksSchema = z.object({
    tasks: z
        .array(
            z.object({
                id: z.string().min(1),
                status: z.enum(TaskStatus),
                position: z.number().int().min(0).max(10_000_000),
            })
        )
        .min(1)
        .max(500),
});

export const getTasksQuerySchema = z.object({
    workspaceId: z.string().min(1),
    projectId: z.string().optional(),
    assigneeId: z.string().optional(),
    status: z.enum(TaskStatus).optional(),
    priority: z.enum(TaskPriority).optional(),
    search: z.string().max(200).optional(),
    dueDate: z.string().optional(),
});

// Form-side schema: keeps raw input types for react-hook-form.
export const taskFormSchema = z.object({
    title: z.string().trim().min(1, "Title is required").max(200, "Title is too long"),
    description: z.string().max(10000, "Description is too long").optional(),
    status: z.enum(TaskStatus, { error: "Status is required" }),
    priority: z.enum(TaskPriority),
    projectId: z.string().min(1, "Project is required"),
    assigneeId: z.string().optional(),
    dueDate: z.date().optional(),
});

export type TaskFormValues = z.infer<typeof taskFormSchema>;

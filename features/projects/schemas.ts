import { z } from "zod";

export const createProjectSchema = z.object({
    name: z.string().min(1, "Project name is required"),
    workspaceId: z.string().min(1, "Workspace ID is required"),
    description: z.string().optional(),
});

export const updateProjectSchema = z.object({
    name: z.string().trim().min(1, "Project name is required").max(100, "Project name is too long"),
    description: z.string().max(2000, "Description is too long").optional(),
});

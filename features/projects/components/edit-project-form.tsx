"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeftIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

import { DottedSeparator } from "@/components/dotted-seperator";
import { toast } from "@/components/toaster";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ProjectImageSection } from "@/features/uploads/components/project-image-section";
import { useConfirm } from "@/hooks/use-confirm";

import { useDeleteProject } from "../api/use-delete-project";
import { useUpdateProject } from "../api/use-update-project";
import { updateProjectSchema } from "../schemas";
import { ProjectAvatar } from "./project-avatar";

interface EditProjectFormProps {
    initialProject: {
        id: string;
        name: string;
        description: string | null;
        workspaceId: string;
        imageUrl: string | null;
    };
}

export const EditProjectForm = ({ initialProject }: EditProjectFormProps) => {
    const router = useRouter();
    const { mutate: updateProject, isPending } = useUpdateProject();
    const { mutate: deleteProject, isPending: isDeleting } = useDeleteProject();

    const [DeleteConfirmationDialog, confirmDelete] = useConfirm(
        "Delete Project",
        "This will permanently delete the project along with all of its tasks and comments.",
        "destructive"
    );

    const form = useForm<z.infer<typeof updateProjectSchema>>({
        resolver: zodResolver(updateProjectSchema),
        defaultValues: {
            name: initialProject.name,
            description: initialProject.description ?? "",
        },
    });

    const projectHref = `/workspaces/${initialProject.workspaceId}/projects/${initialProject.id}`;

    const onSubmit = (values: z.infer<typeof updateProjectSchema>) => {
        updateProject(
            { param: { projectId: initialProject.id }, json: values },
            {
                onSuccess: () => {
                    toast.success("Project updated", { description: values.name });
                    router.push(projectHref);
                    router.refresh();
                },
                onError: (error) => toast.error(error.message),
            }
        );
    };

    const handleDelete = async () => {
        const ok = await confirmDelete();
        if (!ok) return;

        deleteProject(
            { param: { projectId: initialProject.id } },
            {
                onSuccess: () => {
                    toast.success("Project deleted", { description: initialProject.name });
                    router.push(`/workspaces/${initialProject.workspaceId}`);
                },
                onError: (error) => toast.error(error.message),
            }
        );
    };

    return (
        <div className="flex flex-col gap-y-4">
            <DeleteConfirmationDialog />
            <Card className="w-full h-full border-none shadow-none">
                <CardHeader className="flex flex-row items-center gap-x-4 p-7 space-y-0">
                    <Button size="sm" variant="secondary" onClick={() => router.push(projectHref)} className="cursor-pointer">
                        <ArrowLeftIcon className="size-4 mr-2" />
                        Back
                    </Button>
                    <div className="flex items-center gap-x-2">
                        <ProjectAvatar name={initialProject.name} imageUrl={initialProject.imageUrl} />
                        <CardTitle className="text-xl font-bold">{initialProject.name}</CardTitle>
                    </div>
                </CardHeader>
                <div className="px-7">
                    <DottedSeparator />
                </div>
                <CardContent className="p-7">
                    <form onSubmit={form.handleSubmit(onSubmit)} className="w-full">
                        <FieldGroup>
                            <Controller
                                name="name"
                                control={form.control}
                                render={({ field, fieldState }) => (
                                    <Field data-invalid={fieldState.invalid}>
                                        <FieldLabel>Project Name</FieldLabel>
                                        <Input
                                            {...field}
                                            aria-invalid={fieldState.invalid}
                                            placeholder="Enter project name"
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
                                            placeholder="Add an optional project description"
                                            rows={4}
                                        />
                                        {fieldState.error && <FieldError>{fieldState.error.message}</FieldError>}
                                    </Field>
                                )}
                            />
                        </FieldGroup>
                        <DottedSeparator className="my-6" />
                        <div className="flex justify-end">
                            <Button type="submit" className="mr-3 cursor-pointer" disabled={isPending || isDeleting}>
                                {isPending ? "Saving..." : "Save Changes"}
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>

            <ProjectImageSection project={initialProject} />

            <Card className="w-full h-full border-none shadow-none">
                <CardContent className="p-7">
                    <div className="flex flex-col">
                        <h3 className="font-bold">Danger Zone</h3>
                        <p className="text-sm text-muted-foreground">
                            Deleting a project is irreversible and removes all associated tasks and comments.
                        </p>
                        <DottedSeparator className="my-6" />
                        <Button
                            type="button"
                            size="sm"
                            className="mt-6 w-fit ml-auto cursor-pointer"
                            variant="destructive"
                            disabled={isPending || isDeleting}
                            onClick={handleDelete}
                        >
                            {isDeleting ? "Deleting..." : "Delete Project"}
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};

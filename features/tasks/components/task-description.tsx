"use client";

import { PencilIcon, XIcon } from "lucide-react";
import { useState } from "react";

import { DottedSeparator } from "@/components/dotted-seperator";
import { toast } from "@/components/toaster";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

import { useUpdateTask } from "../api/use-update-task";
import type { Task } from "../types";

export const TaskDescription = ({ task }: { task: Task }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [value, setValue] = useState(task.description ?? "");
    const { mutate, isPending } = useUpdateTask();

    const startEditing = () => {
        setValue(task.description ?? "");
        setIsEditing(true);
    };

    const handleSave = () => {
        mutate(
            { param: { taskId: task.id }, json: { description: value } },
            {
                onSuccess: () => setIsEditing(false),
                onError: (error) => toast.error(error.message),
            }
        );
    };

    return (
        <div className="p-4 border rounded-lg">
            <div className="flex items-center justify-between">
                <p className="text-lg font-semibold">Description</p>
                <Button
                    onClick={() => (isEditing ? setIsEditing(false) : startEditing())}
                    size="sm"
                    variant="secondary"
                >
                    {isEditing ? <XIcon className="size-4 mr-2" /> : <PencilIcon className="size-4 mr-2" />}
                    {isEditing ? "Cancel" : "Edit"}
                </Button>
            </div>
            <DottedSeparator className="my-4" />
            {isEditing ? (
                <div className="flex flex-col gap-y-4">
                    <Textarea
                        placeholder="Add a description..."
                        value={value}
                        rows={6}
                        onChange={(e) => setValue(e.target.value)}
                        disabled={isPending}
                        autoFocus
                    />
                    <Button size="sm" className="w-fit ml-auto" onClick={handleSave} disabled={isPending}>
                        {isPending ? "Saving..." : "Save Changes"}
                    </Button>
                </div>
            ) : task.description ? (
                <p className="text-sm text-neutral-700 whitespace-pre-wrap break-words">{task.description}</p>
            ) : (
                <span className="text-sm text-muted-foreground italic">No description set</span>
            )}
        </div>
    );
};

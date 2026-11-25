"use client"

import { useGetProjects } from "@/features/projects/api/use-get-projects"
import { useWorkspaceId } from "@/features/workspaces/hooks/use-workspace-id";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { RiAddCircleFill } from "react-icons/ri"
import { cn } from "@/lib/utils";
import { useCreateProjectModal } from "@/features/projects/hooks/use-create-project-modal";
import { ProjectAvatar } from "@/features/projects/components/project-avatar";

export const Projects = () => {

    const workspaceId = useWorkspaceId();
    const pathname = usePathname();
    const { data: projects } = useGetProjects({ workspaceId });
    const { openModal } = useCreateProjectModal();

    return (
        <div className="flex flex-col gap-y-1.5">
            <div className="flex items-center justify-between">
                <p className="text-[10px] uppercase tracking-wide text-neutral-500">
                    Projects
                </p>
                <RiAddCircleFill
                    className="size-4 text-neutral-500 cursor-pointer hover:opacity-75 transition"
                    onClick={openModal}
                />
            </div>

            {projects?.map((project) => {
                const href = `/workspaces/${workspaceId}/projects/${project.id}`;
                const isActive = pathname === href || pathname.startsWith(`${href}/`);

                return (
                    <Link
                        key={project.id}
                        href={href}
                    >
                        <div className={cn(
                            "flex items-center gap-2 p-2 rounded-md hover:opacity-75 transition cursor-pointer text-neutral-500", 
                            isActive && "bg-white shadow-sm hover:opacity-100 text-primary")}>
                                <ProjectAvatar name={project.name} imageUrl={project.imageUrl} />
                            <span className="truncate text-sm">{project.name}</span>
                        </div>
                    </Link>
                );
            })}
        </div>
    );
}
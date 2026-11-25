"use client";

import { usePathname } from "next/navigation";

const getDescription = (pathname: string) => {
    if (/\/tasks\/[^/]+$/.test(pathname)) return "Track progress and discuss this task";
    if (pathname.endsWith("/tasks")) return "View all of the tasks assigned to you";
    if (pathname.includes("/projects/")) return "Plan and track the work in this project";
    return "Monitor all of your projects and tasks here";
};

export const NavbarTitle = () => {
    const pathname = usePathname();
    return <p className="text-muted-foreground text-sm">{getDescription(pathname)}</p>;
};

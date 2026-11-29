import { redirect } from "next/navigation";

import { getCurrentUser } from "@/features/auth/queries";
import { TaskViewSwitcher } from "@/features/tasks/components/task-view-switcher";

const MyTasksPage = async () => {
    const user = await getCurrentUser();
    if (!user) redirect("/sign-in");

    return (
        <div className="h-full flex flex-col gap-y-4">
            <div>
                <p className="text-lg font-semibold">My Tasks</p>
                <p className="text-sm text-muted-foreground">Everything assigned to you across this workspace.</p>
            </div>
            <TaskViewSwitcher onlyMine />
        </div>
    );
};

export default MyTasksPage;

export enum TaskStatus {
    BACKLOG = "BACKLOG",
    TODO = "TODO",
    IN_PROGRESS = "IN_PROGRESS",
    IN_REVIEW = "IN_REVIEW",
    DONE = "DONE",
}

export enum TaskPriority {
    LOW = "LOW",
    MEDIUM = "MEDIUM",
    HIGH = "HIGH",
    URGENT = "URGENT",
}

export const TASK_STATUSES: TaskStatus[] = [
    TaskStatus.BACKLOG,
    TaskStatus.TODO,
    TaskStatus.IN_PROGRESS,
    TaskStatus.IN_REVIEW,
    TaskStatus.DONE,
];

export const TASK_PRIORITIES: TaskPriority[] = [
    TaskPriority.LOW,
    TaskPriority.MEDIUM,
    TaskPriority.HIGH,
    TaskPriority.URGENT,
];

export const statusLabel: Record<TaskStatus, string> = {
    [TaskStatus.BACKLOG]: "Backlog",
    [TaskStatus.TODO]: "Todo",
    [TaskStatus.IN_PROGRESS]: "In Progress",
    [TaskStatus.IN_REVIEW]: "In Review",
    [TaskStatus.DONE]: "Done",
};

export const priorityLabel: Record<TaskPriority, string> = {
    [TaskPriority.LOW]: "Low",
    [TaskPriority.MEDIUM]: "Medium",
    [TaskPriority.HIGH]: "High",
    [TaskPriority.URGENT]: "Urgent",
};

/** Shape returned by the tasks API (dates arrive as ISO strings over JSON). */
export type TaskUser = {
    id: string;
    fullName: string | null;
    email: string;
    profileImageUrl: string | null;
};

export type TaskProject = {
    id: string;
    name: string;
    imageUrl: string | null;
    workspaceId: string;
};

export type Task = {
    id: string;
    title: string;
    description: string | null;
    status: TaskStatus;
    priority: TaskPriority;
    position: number;
    dueDate: string | null;
    projectId: string;
    assigneeId: string | null;
    reporterId: string | null;
    createdAt: string;
    updatedAt: string;
    project: TaskProject;
    assignee: TaskUser | null;
    reporter: TaskUser | null;
    _count?: { comments: number };
};

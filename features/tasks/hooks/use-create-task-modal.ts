import { parseAsBoolean, parseAsStringEnum, useQueryStates } from "nuqs";

import { TaskStatus } from "../types";

export const useCreateTaskModal = () => {
    const [{ "create-task": isOpen, "create-task-status": initialStatus }, setState] = useQueryStates(
        {
            "create-task": parseAsBoolean.withDefault(false),
            "create-task-status": parseAsStringEnum<TaskStatus>(Object.values(TaskStatus)),
        },
        { clearOnDefault: true }
    );

    const openModal = (status?: TaskStatus) =>
        setState({ "create-task": true, "create-task-status": status ?? null });
    const closeModal = () => setState({ "create-task": false, "create-task-status": null });
    const setIsOpen = (open: boolean) => (open ? openModal() : closeModal());

    return {
        isOpen,
        initialStatus,
        openModal,
        closeModal,
        setIsOpen,
    };
};

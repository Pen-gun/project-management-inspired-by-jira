import { parseAsString, useQueryState } from "nuqs";

export const useEditTaskModal = () => {
    const [taskId, setTaskId] = useQueryState("edit-task", parseAsString);

    const openModal = (id: string) => setTaskId(id);
    const closeModal = () => setTaskId(null);

    return {
        taskId,
        isOpen: Boolean(taskId),
        openModal,
        closeModal,
        setTaskId,
    };
};

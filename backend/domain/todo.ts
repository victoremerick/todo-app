export type TodoRepository = {
    getAll(): Array<Todo>;
    findById(id: string): Todo | null;
    save(todo: Todo): void;
    remove(id: string): void;
};

export const priorities = ["low", "medium", "high"] as const;
export type Priority = (typeof priorities)[number];

export function normalizePriority(priority?: Priority): Priority {
    return priority ?? "medium";
}

export type Todo = {
    id: string;
    description: string;
    done: boolean;
    priority: Priority;
};

export type Priority = "low" | "medium" | "high";
export type AddTodoCommand = { description: string; priority: Priority };

export type TodoTO = { id: string; description: string; done: boolean; priority: Priority };

export type ErrorResponse = {
    code: "todo_not_found" | "description_not_filled_in" | "description_too_long";
    errorMessage: string;
};

export class ApiError extends Error {
    constructor(public response: ErrorResponse) {
        super(response.errorMessage);
    }
}

export async function validateResponse<T = unknown>(response: Response, transform?: (value: unknown) => T): Promise<T> {
    const result = await response.json();
    if (!response.ok) {
        throw new ApiError(result);
    }
    return transform ? transform(result) : (result as T);
}

function isPriority(value: unknown): value is Priority {
    return value === "low" || value === "medium" || value === "high";
}

export function normalizeTodo(value: unknown): TodoTO {
    if (!value || typeof value !== "object") throw new TypeError("Invalid todo response");
    const todo = value as Record<string, unknown>;
    const priority = todo.priority === undefined ? "medium" : todo.priority;
    if (typeof todo.id !== "string" || typeof todo.description !== "string" ||
        typeof todo.done !== "boolean" || !isPriority(priority)) {
        throw new TypeError("Invalid todo response");
    }
    return { id: todo.id, description: todo.description, done: todo.done, priority };
}

export function normalizeTodos(value: unknown): Array<TodoTO> {
    if (!Array.isArray(value)) throw new TypeError("Invalid todo collection response");
    return value.map(normalizeTodo);
}

import { setupServer } from "msw/node";
import { http, HttpResponse } from "msw";
import { faker } from "@faker-js/faker";
import { Priority, TodoTO } from "../lib/api";

let todos: Array<TodoTO> = [];

export function resetTodos(initialTodos: Array<TodoTO> = []) {
    todos = initialTodos.map((todo) => ({ ...todo }));
}

export const mswServer = setupServer(
    http.get("/api/todos", () => {
        return HttpResponse.json(todos);
    }),

    http.put("/api/todos/:todoId/status", async ({ request, params }) => {
        const { todoId } = params;
        const { done } = (await request.json()) as { done: boolean };
        const foundTodo = todos.find((t) => t.id === todoId);
        if (foundTodo) {
            foundTodo.done = done;
        }
        return HttpResponse.json({});
    }),

    http.post("/api/todos", async ({ request }) => {
        const { description, priority } = (await request.json()) as { description: string; priority: Priority };
        const newTodo: TodoTO = { id: faker.string.uuid(), description, done: false, priority };
        todos.push(newTodo);
        return HttpResponse.json(newTodo);
    }),

    http.delete("/api/todos/:todoId", ({ params }) => {
        todos = todos.filter((todo) => todo.id !== params.todoId);
        return HttpResponse.json({});
    }),
);

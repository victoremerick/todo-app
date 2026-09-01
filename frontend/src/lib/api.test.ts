import { normalizeTodo, normalizeTodos, validateResponse } from "./api";

const response = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });

test("normalizes a legacy todo without priority to medium", async () => {
    const todo = await validateResponse(response({ id: "1", description: "Legacy", done: false }), normalizeTodo);
    expect(todo.priority).toBe("medium");
});

test("preserves every canonical priority in collection responses", () => {
    const todos = normalizeTodos((["low", "medium", "high"] as const).map((priority) =>
        ({ id: priority, description: priority, done: false, priority })));
    expect(todos.map(({ priority }) => priority)).toEqual(["low", "medium", "high"]);
});

test("rejects an explicitly unknown priority", () => {
    expect(() => normalizeTodo({ id: "1", description: "Invalid", done: false, priority: "urgent" }))
        .toThrow("Invalid todo response");
});

test("rejects an explicitly null priority", () => {
    expect(() => normalizeTodo({ id: "1", description: "Invalid", done: false, priority: null }))
        .toThrow("Invalid todo response");
});

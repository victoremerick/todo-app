import { TodoRepository } from "../domain/todo.js";
import { InMemoryTodoRepository } from "../infrastructure/outgoing.js";
import { MarkTodoStatus, initMarkTodoStatus } from "./mark-todo-status.js";
import { ErrorCode } from "./types.js";

describe("Mark Todo Status", () => {
    let markTodoStatus: MarkTodoStatus;
    let todoRepository: TodoRepository;

    beforeEach(() => {
        todoRepository = new InMemoryTodoRepository();
        markTodoStatus = initMarkTodoStatus(todoRepository);
    });

    test("can mark todo as done", () => {
        todoRepository.save({
            id: "1",
            description: "do something",
            done: false,
            priority: "high",
        });
        const result = markTodoStatus({ id: "1", done: true });
        expect(todoRepository.findById("1")).toEqual({
            id: "1",
            description: "do something",
            done: true,
            priority: "high",
        });
        expect(result).toMatchObject({ status: "OK" });
    });

    test("can mark todo as todo", () => {
        todoRepository.save({
            id: "1",
            description: "do something",
            done: true,
            priority: "low",
        });
        const result = markTodoStatus({ id: "1", done: false });
        expect(todoRepository.findById("1")).toMatchObject({ done: false });
        expect(result).toMatchObject({ status: "OK" });
    });

    test("preserves a normalized legacy todo when changing its status", () => {
        const legacyTodo = { id: "legacy", description: "old todo", done: false };
        todoRepository = new InMemoryTodoRepository([legacyTodo]);
        markTodoStatus = initMarkTodoStatus(todoRepository);

        markTodoStatus({ id: legacyTodo.id, done: true });

        expect(todoRepository.findById(legacyTodo.id)).toEqual({
            ...legacyTodo,
            done: true,
            priority: "medium",
        });
    });

    test("gives error when todo not found", () => {
        const result = markTodoStatus({ id: "1", done: false });
        expect(result).toEqual({
            status: "ERROR",
            code: ErrorCode.TodoNotFound,
            errorMessage: "Could not find todo",
        });
    });
});

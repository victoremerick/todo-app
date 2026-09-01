import { randomUUID } from "crypto";
import { priorities, Todo, TodoRepository } from "../domain/todo.js";
import { InMemoryTodoRepository } from "./outgoing.js";

function aTodo(overrides: Partial<Todo> = {}): Todo {
    return {
        id: randomUUID(),
        description: "go to gym",
        done: false,
        priority: "medium",
        ...overrides,
    };
}
describe("InMemoryTodoRepository", () => {
    let repository: TodoRepository;

    beforeEach(() => {
        repository = new InMemoryTodoRepository();
    });

    it.each(priorities)("preserves %s priority", (priority) => {
        const todo = aTodo({ priority });
        repository.save(todo);

        expect(repository.getAll()).toEqual([todo]);
        expect(repository.findById(todo.id)).toEqual(todo);
    });

    it("should initially return an empty list of todos", () => {
        const result = repository.getAll();
        expect(result).toEqual([]);
    });

    it("should get previously saved todos", () => {
        const todo = aTodo();
        repository.save(todo);
        const result = repository.getAll();
        expect(result).toEqual([todo]);
    });

    it("should get a todo with a given id", () => {
        const todo = aTodo();
        repository.save(todo);
        const result = repository.findById(todo.id);
        expect(result).toEqual(todo);
    });

    it("should return null if id not found", () => {
        const result = repository.findById(randomUUID());
        expect(result).toBeNull();
    });

    it("materializes legacy todos with medium priority", () => {
        const legacyTodo = { id: "legacy", description: "Old todo", done: false };
        repository = new InMemoryTodoRepository([legacyTodo]);

        expect(repository.getAll()).toEqual([{ ...legacyTodo, priority: "medium" }]);
        expect(repository.findById(legacyTodo.id)).toEqual({
            ...legacyTodo,
            priority: "medium",
        });
    });

    it("should update an existing todo if id exists", () => {
        const todo = aTodo();
        repository.save(todo);
        const updatedTodo = { ...todo, name: "Do something else" };
        repository.save(updatedTodo);
        expect(repository.getAll()).toEqual([updatedTodo]);
    });

    it("should save a new todo if id does not exists", () => {
        const todo = aTodo();
        repository.save(todo);
        const newTodo = aTodo();
        repository.save(newTodo);
        expect(repository.getAll()).toEqual([todo, newTodo]);
    });

    it("should remove a todo if it exists", () => {
        const todo = aTodo();
        repository.save(todo);
        repository.remove(todo.id);
        expect(repository.getAll()).toEqual([]);
    });

    it("should not remove a todo if id does not exist", () => {
        const todo = aTodo();
        repository.save(todo);
        repository.remove(randomUUID());
        expect(repository.getAll()).toEqual([todo]);
    });
});

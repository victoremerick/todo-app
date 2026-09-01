import { normalizePriority, Priority, Todo, TodoRepository } from "../domain/todo.js";

type StoredTodo = Omit<Todo, "priority"> & { priority?: Priority };

export class InMemoryTodoRepository implements TodoRepository {
    private todos: Array<StoredTodo>;

    constructor(initialTodos: Array<StoredTodo> = []) {
        this.todos = [...initialTodos];
    }

    private materialize(todo: StoredTodo): Todo {
        return { ...todo, priority: normalizePriority(todo.priority) };
    }

    getAll(): Array<Todo> {
        return this.todos.map((todo) => this.materialize(todo));
    }

    findById(id: string): Todo | null {
        const todo = this.todos.find((candidate) => candidate.id === id);
        return todo ? this.materialize(todo) : null;
    }

    save(todo: Todo): void {
        const index = this.todos.findIndex(({ id }) => id === todo.id);
        if (index >= 0) {
            this.todos[index] = todo;
        } else {
            this.todos.push(todo);
        }
    }

    remove(id: string): void {
        const index = this.todos.findIndex((todo) => id === todo.id);
        if (index >= 0) {
            this.todos.splice(index, 1);
        }
    }
}

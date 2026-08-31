import axios, { AxiosInstance } from "axios";
import { Priority } from "../domain/todo.js";
import { routes } from "../infrastructure/incoming.js";
import { dependencyInjection } from "./dependency-injection.js";
import fastify, { FastifyInstance } from "fastify";

describe("Todo API E2E flow", () => {
    let app: FastifyInstance;
    let client: AxiosInstance;

    beforeAll(async () => {
        app = fastify();
        await app.register(dependencyInjection, { routes }).listen();
        client = axios.create({ baseURL: `http://localhost:${app.addresses()[0].port}/` });
    });

    afterAll(async () => app.close());

    it("validates, persists, completes, reads, and deletes todos with priorities", async () => {
        expect(await getAllTodos()).toEqual([]);

        const invalid = await client
            .post("/api/todos", { description: "Invalid", priority: "urgent" })
            .catch((error) => error.response);
        expect(invalid.status).toBe(400);
        expect(await getAllTodos()).toEqual([]);

        const inputs: Array<{ description: string; priority?: Priority }> = [
            { description: "Low task", priority: "low" },
            { description: "Medium task", priority: "medium" },
            { description: "High task", priority: "high" },
            { description: "Legacy task" },
        ];

        const created = [];
        for (const input of inputs) {
            const todo = await createTodo(input);
            expect(todo).toMatchObject({
                description: input.description,
                done: false,
                priority: input.priority ?? "medium",
            });
            created.push(todo);
        }

        expect(await getAllTodos()).toEqual(created);

        for (const todo of created) {
            await client.put(`/api/todos/${todo.id}/status`, { done: true });
            expect((await client.get(`/api/todos/${todo.id}`)).data).toEqual({
                ...todo,
                done: true,
            });
        }

        for (const todo of created) await client.delete(`/api/todos/${todo.id}`);
        expect(await getAllTodos()).toEqual([]);
    });

    const getAllTodos = () => client.get("/api/todos").then((response) => response.data);
    const createTodo = (todo: { description: string; priority?: Priority }) =>
        client.post("/api/todos", todo).then((response) => response.data);
});

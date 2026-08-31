import { http, HttpResponse } from "msw";
import { TodoTO } from "../../lib/api";
import { mswServer, resetTodos } from "../../test-lib/test-server";
import { render, screen, waitFor, within } from "../../test-lib/test-utils";
import { TodoList } from ".";

const todos: Array<TodoTO> = [
    { id: "low", description: "Tarefa baixa", done: false, priority: "low" },
    { id: "medium", description: "Tarefa média", done: false, priority: "medium" },
    { id: "high", description: "Tarefa alta", done: false, priority: "high" },
];

test("shows readable priorities and starts with Todas active", async () => {
    resetTodos(todos);
    render(<TodoList />);

    expect(await screen.findByText("Tarefa baixa")).toBeInTheDocument();
    expect(screen.getByText("Prioridade: Baixa")).toBeInTheDocument();
    expect(screen.getByText("Prioridade: Média")).toBeInTheDocument();
    expect(screen.getByText("Prioridade: Alta")).toBeInTheDocument();

    const filters = screen.getByLabelText("Filtrar por prioridade");
    expect(within(filters).getByRole("button", { name: "Todas" })).toHaveAttribute("aria-pressed", "true");
    expect(within(filters).getByRole("button", { name: "Baixa" })).toHaveAttribute("aria-pressed", "false");
});

test.each([
    ["Baixa", "Tarefa baixa", ["Tarefa média", "Tarefa alta"]],
    ["Média", "Tarefa média", ["Tarefa baixa", "Tarefa alta"]],
    ["Alta", "Tarefa alta", ["Tarefa baixa", "Tarefa média"]],
] as const)("filters by %s without changing the global count", async (label, visible, hidden) => {
    resetTodos(todos);
    const { user } = render(<TodoList />);
    await screen.findByText("Tarefa baixa");

    await user.click(screen.getByRole("button", { name: label }));

    expect(screen.getByText(visible)).toBeInTheDocument();
    hidden.forEach((description) => expect(screen.queryByText(description)).not.toBeInTheDocument());
    expect(screen.getByText("3 todos left")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: label })).toHaveAttribute("aria-pressed", "true");

    await user.click(screen.getByRole("button", { name: "Todas" }));
    todos.forEach(({ description }) => expect(screen.getByText(description)).toBeInTheDocument());
});

test("materializes legacy todos as medium and does not mutate the response collection", async () => {
    const legacy = Object.freeze([Object.freeze({ id: "legacy", description: "Tarefa legada", done: false })]);
    mswServer.use(http.get("/api/todos", () => HttpResponse.json(legacy)));
    const { user } = render(<TodoList />);

    expect(await screen.findByText("Prioridade: Média")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Média" }));
    expect(screen.getByText("Tarefa legada")).toBeInTheDocument();
    expect(legacy).toEqual([{ id: "legacy", description: "Tarefa legada", done: false }]);
});

test("completion preserves priority and deletion works under an active filter", async () => {
    resetTodos(todos);
    const statusBodies: Array<unknown> = [];
    mswServer.use(http.put("/api/todos/:todoId/status", async ({ request }) => {
        statusBodies.push(await request.json());
        return HttpResponse.json({});
    }));
    const { user } = render(<TodoList />);
    await screen.findByText("Tarefa alta");
    await user.click(screen.getByRole("button", { name: "Alta" }));

    await user.click(screen.getByRole("checkbox", { name: "Tarefa alta" }));
    await waitFor(() => expect(statusBodies).toEqual([{ done: true }]));
    expect(screen.getByText("Prioridade: Alta")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Remove" }));
    await waitFor(() => expect(screen.queryByText("Tarefa alta")).not.toBeInTheDocument());
    expect(screen.getByText("2 todos left")).toBeInTheDocument();
});

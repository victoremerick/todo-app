import { render, screen, within } from "./test-lib/test-utils";
import App from "./app";
import { resetTodos } from "./test-lib/test-server";

test("renders title", async () => {
    render(<App />);
    const title = screen.getByRole("heading", { name: /Todo/i });
    expect(title).toBeInTheDocument();
});

test("keeps all priorities across a fresh frontend query while the backend remains alive", async () => {
    const firstRender = render(<App />);
    const description = await screen.findByRole("textbox", { name: "Description" });
    const priority = screen.getByRole("combobox", { name: "Prioridade" });

    for (const todo of [
        { description: "Low priority", label: "Baixa" },
        { description: "Medium priority", label: "Média" },
        { description: "High priority", label: "Alta" },
    ]) {
        await firstRender.user.type(description, todo.description);
        await firstRender.user.selectOptions(priority, todo.label);
        await firstRender.user.click(screen.getByRole("button", { name: "Add" }));
        expect(await screen.findByText(todo.description)).toBeInTheDocument();
    }

    firstRender.unmount();
    render(<App />);

    for (const [descriptionText, priorityText] of [
        ["Low priority", "Prioridade: Baixa"],
        ["Medium priority", "Prioridade: Média"],
        ["High priority", "Prioridade: Alta"],
    ]) {
        const item = (await screen.findByText(descriptionText)).closest("li");
        expect(item).not.toBeNull();
        expect(within(item!).getByText(priorityText)).toBeInTheDocument();
    }
    expect(screen.getByText("3 todos left")).toBeInTheDocument();
});

test("normalizes, filters, completes and deletes a legacy todo without priority", async () => {
    resetTodos([
        { id: "legacy", description: "Legacy todo", done: false },
        { id: "high", description: "High todo", done: false, priority: "high" },
    ]);
    const { user } = render(<App />);

    const legacyItem = (await screen.findByText("Legacy todo")).closest("li");
    expect(legacyItem).not.toBeNull();
    expect(within(legacyItem!).getByText("Prioridade: Média")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Média" }));
    expect(screen.getByText("Legacy todo")).toBeInTheDocument();
    expect(screen.queryByText("High todo")).not.toBeInTheDocument();
    expect(screen.getByText("2 todos left")).toBeInTheDocument();

    await user.click(within(legacyItem!).getByRole("checkbox"));
    expect(await screen.findByText("1 todo left")).toBeInTheDocument();
    expect(within(legacyItem!).getByText("Prioridade: Média")).toBeInTheDocument();

    await user.click(within(legacyItem!).getByRole("button", { name: /remove/i }));
    await user.click(screen.getByRole("button", { name: "Todas" }));
    expect(await screen.findByText("High todo")).toBeInTheDocument();
    expect(screen.queryByText("Legacy todo")).not.toBeInTheDocument();
});

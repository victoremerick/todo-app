import { http, HttpResponse } from "msw";
import { render, screen, within } from "../../test-lib/test-utils";
import { mswServer } from "../../test-lib/test-server";
import { AddTodoForm } from "./index.tsx";
import App from "../../app";

test("shows exactly three labeled options and initially selects medium", () => {
    render(<AddTodoForm />);
    const select = screen.getByRole("combobox", { name: "Prioridade" });
    expect(select).toHaveValue("medium");
    expect(within(select).getAllByRole("option").map((option) => option.textContent))
        .toEqual(["Baixa", "Média", "Alta"]);
});

test.each([["Baixa", "low"], ["Média", "medium"], ["Alta", "high"]] as const)(
    "posts %s as %s and resets after success", async (_label, priority) => {
        let postedBody: unknown;
        mswServer.use(http.post("/api/todos", async ({ request }) => {
            postedBody = await request.json();
            return HttpResponse.json({ id: "created", description: "Write tests", done: false, priority });
        }));
        const { user } = render(<AddTodoForm />);
        await user.type(screen.getByRole("textbox", { name: "Description" }), "Write tests");
        await user.selectOptions(screen.getByRole("combobox", { name: "Prioridade" }), priority);
        await user.click(screen.getByRole("button", { name: "Add" }));

        expect(postedBody).toEqual({ description: "Write tests", priority });
        expect(await screen.findByRole("textbox", { name: "Description" })).toHaveValue("");
        expect(screen.getByRole("combobox", { name: "Prioridade" })).toHaveValue("medium");
    },
);

test("keeps existing description validation", async () => {
    const { user } = render(<AddTodoForm />);
    const description = screen.getByRole("textbox", { name: "Description" });
    const add = screen.getByRole("button", { name: "Add" });
    expect(add).toBeDisabled();
    await user.type(description, "   ");
    expect(add).toBeDisabled();
    await user.type(description, "valid");
    expect(add).toBeEnabled();
});

test("does not reset fields after a failed creation", async () => {
    mswServer.use(http.post("/api/todos", () => HttpResponse.json(
        { code: "description_too_long", errorMessage: "Description is too long" }, { status: 400 },
    )));
    const { user } = render(<AddTodoForm />);
    await user.type(screen.getByRole("textbox", { name: "Description" }), "Keep me");
    await user.selectOptions(screen.getByRole("combobox", { name: "Prioridade" }), "high");
    await user.click(screen.getByRole("button", { name: "Add" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Description is too long");
    expect(screen.getByRole("textbox", { name: "Description" })).toHaveValue("Keep me");
    expect(screen.getByRole("combobox", { name: "Prioridade" })).toHaveValue("high");
});

test("makes a successfully created todo available through the refreshed query", async () => {
    const { user } = render(<App />);
    await user.type(screen.getByRole("textbox", { name: "Description" }), "Consultable todo");
    await user.selectOptions(screen.getByRole("combobox", { name: "Prioridade" }), "high");
    await user.click(screen.getByRole("button", { name: "Add" }));

    expect(await screen.findByText("Consultable todo")).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Prioridade" })).toHaveValue("medium");
});

import { countTodosLeft } from "./count.ts";

test("counts every unfinished todo in the complete collection", () => {
    const todos = [
        { id: "1", description: "Baixa", done: false, priority: "low" as const },
        { id: "2", description: "Média", done: true, priority: "medium" as const },
        { id: "3", description: "Alta", done: false, priority: "high" as const },
    ];

    expect(countTodosLeft(todos)).toBe(2);
});

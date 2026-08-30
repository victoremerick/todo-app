import { normalizePriority, priorities } from "./todo.js";

describe("Todo priority", () => {
    test.each(priorities)("preserves canonical %s priority", (priority) => {
        expect(normalizePriority(priority)).toBe(priority);
    });

    test("defaults an omitted legacy priority to medium", () => {
        expect(normalizePriority()).toBe("medium");
    });
});

import { isValid } from "./validate.ts";

test.each([
    ["", false],
    ["   ", false],
    ["Comprar leite", true],
    ["a".repeat(99), true],
    ["a".repeat(100), false],
])("validates description %j", (description, expected) => {
    expect(isValid(description)).toBe(expected);
});

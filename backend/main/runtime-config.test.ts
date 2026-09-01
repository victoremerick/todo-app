import { loadBackendRuntimeConfig } from "./runtime-config.js";

describe("backend runtime configuration", () => {
    test("preserves the native defaults", () => {
        expect(loadBackendRuntimeConfig({})).toEqual({ host: "127.0.0.1", port: 8001 });
    });

    test("accepts an externally configured binding", () => {
        expect(
            loadBackendRuntimeConfig({ BACKEND_HOST: "0.0.0.0", BACKEND_PORT: "18001" }),
        ).toEqual({ host: "0.0.0.0", port: 18001 });
    });

    test.each([
        [{ BACKEND_HOST: "http://backend" }, "BACKEND_HOST"],
        [{ BACKEND_HOST: "999.999.999.999" }, "BACKEND_HOST"],
        [{ BACKEND_PORT: "0" }, "BACKEND_PORT"],
        [{ BACKEND_PORT: "8001.5" }, "BACKEND_PORT"],
    ] as const)(
        "rejects invalid configuration without echoing its value",
        (environment, variable) => {
            let error: unknown;
            try {
                loadBackendRuntimeConfig(environment);
            } catch (caught) {
                error = caught;
            }
            expect(error).toBeInstanceOf(Error);
            expect((error as Error).message).toContain(variable);
            expect((error as Error).message).not.toContain(Object.values(environment)[0]);
        },
    );
});

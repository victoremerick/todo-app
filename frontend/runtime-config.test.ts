import { loadFrontendRuntimeConfig } from "./runtime-config";

describe("frontend runtime configuration", () => {
    test("preserves the native defaults", () => {
        expect(loadFrontendRuntimeConfig({})).toEqual({
            host: "127.0.0.1",
            port: 3000,
            proxyTarget: "http://localhost:8001",
        });
    });

    test("accepts external binding and internal proxy configuration", () => {
        expect(
            loadFrontendRuntimeConfig({
                FRONTEND_HOST: "0.0.0.0",
                FRONTEND_PORT: "13000",
                FRONTEND_PROXY_TARGET: "http://backend:8001",
            }),
        ).toEqual({ host: "0.0.0.0", port: 13000, proxyTarget: "http://backend:8001" });
    });

    test.each([
        [{ FRONTEND_HOST: "host/name" }, "FRONTEND_HOST"],
        [{ FRONTEND_PORT: "65536" }, "FRONTEND_PORT"],
        [{ FRONTEND_PORT: "3e3" }, "FRONTEND_PORT"],
        [{ FRONTEND_PROXY_TARGET: "ftp://backend:8001" }, "FRONTEND_PROXY_TARGET"],
        [{ FRONTEND_PROXY_TARGET: "http://user:pass@backend:8001" }, "FRONTEND_PROXY_TARGET"],
    ] as const)(
        "rejects invalid configuration without echoing its value",
        (environment, variable) => {
            let error: unknown;
            try {
                loadFrontendRuntimeConfig(environment);
            } catch (caught) {
                error = caught;
            }
            expect(error).toBeInstanceOf(Error);
            expect((error as Error).message).toContain(variable);
            expect((error as Error).message).not.toContain(Object.values(environment)[0]);
        },
    );
});

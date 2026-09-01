/// <reference types="vitest" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { loadFrontendRuntimeConfig } from "./runtime-config";

const runtimeConfig = loadFrontendRuntimeConfig();

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [react()],
    server: {
        host: runtimeConfig.host,
        port: runtimeConfig.port,
        strictPort: true,
        proxy: {
            "/api": {
                target: runtimeConfig.proxyTarget,
                changeOrigin: true,
            },
        },
    },
    test: {
        globals: true,
        environment: "jsdom",
        setupFiles: "src/setupTests.ts",
    },
});

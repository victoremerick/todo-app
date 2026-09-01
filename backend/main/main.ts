import Fastify from "fastify";
import { dependencyInjection } from "./dependency-injection.js";
import { routes } from "../infrastructure/incoming.js";
import { JsonSchemaToTsProvider } from "@fastify/type-provider-json-schema-to-ts";
import { loadBackendRuntimeConfig } from "./runtime-config.js";

const app = Fastify({ logger: true }).withTypeProvider<JsonSchemaToTsProvider>();
const runtimeConfig = loadBackendRuntimeConfig();

app.register(dependencyInjection, { routes });

try {
    const address = await app.listen(runtimeConfig);
    app.log.info(`⚡️ Server started on ${address}`);
} catch (err) {
    app.log.error(err);
    process.exit(1);
}

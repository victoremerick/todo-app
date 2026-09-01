import { isIP } from "node:net";

export type BackendRuntimeConfig = {
    host: string;
    port: number;
};

const hostNamePattern =
    /^(?=.{1,253}$)(?:[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?\.)*[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?$/i;

function parseHost(value: string | undefined): string {
    const host = value ?? "127.0.0.1";
    const looksLikeInvalidIpv4 = /^\d+(?:\.\d+){3}$/.test(host) && isIP(host) !== 4;
    if (looksLikeInvalidIpv4 || (isIP(host) === 0 && !hostNamePattern.test(host))) {
        throw new Error("Invalid BACKEND_HOST: expected an IP address or hostname");
    }
    return host;
}

function parsePort(value: string | undefined): number {
    const rawPort = value ?? "8001";
    if (!/^\d+$/.test(rawPort)) {
        throw new Error("Invalid BACKEND_PORT: expected an integer from 1 to 65535");
    }
    const port = Number(rawPort);
    if (!Number.isSafeInteger(port) || port < 1 || port > 65535) {
        throw new Error("Invalid BACKEND_PORT: expected an integer from 1 to 65535");
    }
    return port;
}

export function loadBackendRuntimeConfig(
    environment: NodeJS.ProcessEnv = process.env,
): BackendRuntimeConfig {
    return {
        host: parseHost(environment.BACKEND_HOST),
        port: parsePort(environment.BACKEND_PORT),
    };
}

import { isIP } from "node:net";

export type FrontendRuntimeConfig = {
    host: string;
    port: number;
    proxyTarget: string;
};

const hostNamePattern =
    /^(?=.{1,253}$)(?:[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?\.)*[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?$/i;

function parseHost(value: string | undefined): string {
    const host = value ?? "127.0.0.1";
    const looksLikeInvalidIpv4 = /^\d+(?:\.\d+){3}$/.test(host) && isIP(host) !== 4;
    if (looksLikeInvalidIpv4 || (isIP(host) === 0 && !hostNamePattern.test(host))) {
        throw new Error("Invalid FRONTEND_HOST: expected an IP address or hostname");
    }
    return host;
}

function parsePort(value: string | undefined): number {
    const rawPort = value ?? "3000";
    if (!/^\d+$/.test(rawPort)) {
        throw new Error("Invalid FRONTEND_PORT: expected an integer from 1 to 65535");
    }
    const port = Number(rawPort);
    if (!Number.isSafeInteger(port) || port < 1 || port > 65535) {
        throw new Error("Invalid FRONTEND_PORT: expected an integer from 1 to 65535");
    }
    return port;
}

function parseProxyTarget(value: string | undefined): string {
    const target = value ?? "http://localhost:8001";
    let url: URL;
    try {
        url = new URL(target);
    } catch {
        throw new Error("Invalid FRONTEND_PROXY_TARGET: expected an HTTP origin URL");
    }
    if (
        !["http:", "https:"].includes(url.protocol) ||
        !url.hostname ||
        url.username ||
        url.password ||
        (url.pathname !== "/" && url.pathname !== "") ||
        url.search ||
        url.hash
    ) {
        throw new Error("Invalid FRONTEND_PROXY_TARGET: expected an HTTP origin URL");
    }
    return target;
}

export function loadFrontendRuntimeConfig(
    environment: NodeJS.ProcessEnv = process.env,
): FrontendRuntimeConfig {
    return {
        host: parseHost(environment.FRONTEND_HOST),
        port: parsePort(environment.FRONTEND_PORT),
        proxyTarget: parseProxyTarget(environment.FRONTEND_PROXY_TARGET),
    };
}

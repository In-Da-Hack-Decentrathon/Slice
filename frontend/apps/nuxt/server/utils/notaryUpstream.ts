import type { H3Event } from "h3";
import { createError, getRequestHeaders } from "h3";

export interface NotaryRuntimeConfig {
  notaryBackendBaseUrl?: string;
  notaryUseMock?: boolean;
  notaryAllowDemoSession?: boolean;
}

export type NotaryUpstreamMode = "mock" | "proxy" | "unset";

export function notaryUpstreamMode(config: NotaryRuntimeConfig): NotaryUpstreamMode {
  if (config.notaryUseMock) return "mock";
  const base = (config.notaryBackendBaseUrl ?? "").trim();
  if (base.length > 0) return "proxy";
  return "unset";
}

export function requireNotaryUpstream(
  config: NotaryRuntimeConfig,
): "mock" | "proxy" {
  const m = notaryUpstreamMode(config);
  if (m === "unset") {
    throw createError({
      statusCode: 503,
      statusMessage: "Service Unavailable",
      message: "notary_backend_not_configured",
      data: {
        hint:
          "Set NUXT_NOTARY_BACKEND_BASE_URL to your notary API base (path that serves /ballots, same contract as this BFF) or NUXT_NOTARY_USE_MOCK=true for in-memory demo data. See .env.example and README.",
      },
    });
  }
  return m;
}

function forwardAuthHeaders(event: H3Event): Record<string, string> {
  const h = getRequestHeaders(event);
  const out: Record<string, string> = {};
  const cookie = h.cookie;
  if (typeof cookie === "string" && cookie.length > 0) {
    out.cookie = cookie;
  }
  const auth = h.authorization;
  if (typeof auth === "string" && auth.length > 0) {
    out.authorization = auth;
  }
  return out;
}

/**
 * Server-side proxy to the real notary API. Forwards session cookies / Authorization.
 */
export async function proxyNotaryJson(
  event: H3Event,
  backendBaseUrl: string,
  pathAndQuery: string,
  opts: { method?: string; body?: unknown } = {},
): Promise<unknown> {
  const base = backendBaseUrl.replace(/\/$/, "");
  const path = pathAndQuery.startsWith("/") ? pathAndQuery : `/${pathAndQuery}`;
  const url = `${base}${path}`;
  const method = opts.method ?? "GET";
  const headers: Record<string, string> = {
    accept: "application/json",
    ...forwardAuthHeaders(event),
  };
  if (opts.body !== undefined) {
    headers["content-type"] = "application/json";
  }
  const res = await fetch(url, {
    method,
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) {
    let data: unknown = text;
    try {
      data = JSON.parse(text) as unknown;
    } catch {
      /* keep text */
    }
    throw createError({
      statusCode: res.status,
      statusMessage: res.statusText,
      data,
    });
  }
  if (!text) return null;
  return JSON.parse(text) as unknown;
}

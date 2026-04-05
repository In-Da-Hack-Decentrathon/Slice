import type { H3Event } from "h3";
import { appendResponseHeader, createError, getRequestHeaders } from "h3";

export interface AuthRuntimeShape {
  auth?: {
    backendOrigin?: string;
    useMockBff?: boolean;
  };
}

export type AuthUpstreamMode = "mock" | "proxy" | "unset";

export function authUpstreamMode(config: AuthRuntimeShape): AuthUpstreamMode {
  if (config.auth?.useMockBff) return "mock";
  const base = (config.auth?.backendOrigin ?? "").trim();
  if (base.length > 0) return "proxy";
  return "unset";
}

export function requireAuthUpstream(config: AuthRuntimeShape): "mock" | "proxy" {
  const m = authUpstreamMode(config);
  if (m === "unset") {
    throw createError({
      statusCode: 503,
      statusMessage: "Service Unavailable",
      message: "auth_backend_not_configured",
      data: {
        hint:
          "Set NUXT_AUTH_BACKEND_ORIGIN to your backend origin (it must serve the same /api/auth/* JSON routes as this BFF), or NUXT_AUTH_USE_MOCK_BFF=true for in-process mock auth (used by `npm run dev:e2e`). See .env.example and README.",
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

function collectSetCookieValues(res: Response): string[] {
  const headers = res.headers as Headers & { getSetCookie?: () => string[] };
  if (typeof headers.getSetCookie === "function") {
    return headers.getSetCookie();
  }
  const single = res.headers.get("set-cookie");
  return single ? [single] : [];
}

/**
 * Upstream Kratos/BFF often emits `Domain=<backend host>`. The browser talks to
 * this Nuxt origin only, so strip `Domain` and let the cookie become host-only
 * for the app (JSON-first BFF; STA-82 cookie posture).
 */
function rewriteUpstreamSetCookieForProxy(setCookie: string): string {
  return setCookie.replace(/;\s*Domain=[^;]*/gi, "");
}

/** Append upstream `Set-Cookie` headers to the Nitro response (multiple cookies supported). */
function mirrorUpstreamSetCookieHeaders(event: H3Event, res: Response): void {
  for (const raw of collectSetCookieValues(res)) {
    const v = rewriteUpstreamSetCookieForProxy(raw).trim();
    if (v.length > 0) {
      appendResponseHeader(event, "set-cookie", v);
    }
  }
}

/**
 * Proxy to the real auth API (same path layout as this app: /api/auth/*).
 */
export async function proxyAuthJson(
  event: H3Event,
  backendOrigin: string,
  path: string,
  opts: { method?: string; body?: unknown } = {},
): Promise<unknown> {
  const base = backendOrigin.replace(/\/$/, "");
  const p = path.startsWith("/") ? path : `/${path}`;
  const url = `${base}${p}`;
  const method = opts.method ?? "GET";
  const headers: Record<string, string> = {
    accept: "application/json",
    ...forwardAuthHeaders(event),
  };
  if (opts.body !== undefined) {
    headers["content-type"] = "application/json";
  }
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
  } catch (e) {
    throw createError({
      statusCode: 502,
      statusMessage: "Bad Gateway",
      message: "auth_backend_unreachable",
      data: { url, cause: e instanceof Error ? e.message : String(e) },
    });
  }
  const text = await res.text();
  mirrorUpstreamSetCookieHeaders(event, res);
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

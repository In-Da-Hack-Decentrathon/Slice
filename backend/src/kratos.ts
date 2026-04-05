/**
 * Ory Kratos integration helpers (STA-88 / ADR STA-82).
 * BFF proxies public Kratos routes; validates inbound webhooks; resolves L2 subject id.
 */

import { createHash, timingSafeEqual } from "node:crypto";

/** Safe to return to API clients when `kratosWhoami` or upstream fetch fails (no raw TCP/DNS details). */
export const KRATOS_UNREACHABLE_CLIENT_MESSAGE =
  "Unable to reach the identity service. Try again shortly.";

const KRATOS_PUBLIC_URL = (
  process.env.KRATOS_PUBLIC_URL ?? "http://127.0.0.1:4433"
).replace(/\/$/, "");

const WEBHOOK_SECRET = process.env.KRATOS_WEBHOOK_SECRET ?? "";

const KRATOS_ADMIN_URL = (process.env.KRATOS_ADMIN_URL ?? "").replace(/\/$/, "");
const KRATOS_ADMIN_API_TOKEN = process.env.KRATOS_ADMIN_API_TOKEN ?? "";

/** Strip hop-by-hop / server-controlled headers before forwarding. */
const HOP_BY_HOP = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailers",
  "transfer-encoding",
  "upgrade",
  "host",
]);

export function kratosConfigured(): boolean {
  return Boolean(KRATOS_PUBLIC_URL);
}

/** When `KRATOS_ENABLED=false`, BFF proxy, wallet link, and related routes return 503. */
export function kratosBffEnabled(): boolean {
  return process.env.KRATOS_ENABLED !== "false";
}

export async function kratosWhoami(
  cookieHeader: string | null,
): Promise<{ ok: true; status: number; json: unknown } | { ok: false; error: string }> {
  try {
    const res = await fetch(`${KRATOS_PUBLIC_URL}/sessions/whoami`, {
      method: "GET",
      headers: cookieHeader ? { Cookie: cookieHeader } : {},
      redirect: "manual",
    });
    const text = await res.text();
    let json: unknown;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = { raw: text };
    }
    return { ok: true, status: res.status, json };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return { ok: false, error: msg };
  }
}

/** Extract Kratos identity id from a successful whoami payload, if present. */
export function identityIdFromWhoami(json: unknown): string | undefined {
  if (!json || typeof json !== "object") return undefined;
  const id = (json as { identity?: { id?: string } }).identity?.id;
  return typeof id === "string" ? id : undefined;
}

/**
 * Strip traits / verbose identity fields from whoami for `GET /v1/auth/session` unless
 * `KRATOS_SESSION_EXPOSE_FULL_WHOAMI=true` (DevSecOps: reduce accidental PII in API responses).
 */
export function publicWhoamiForSession(json: unknown): unknown {
  if (process.env.KRATOS_SESSION_EXPOSE_FULL_WHOAMI === "true") return json;
  if (!json || typeof json !== "object") return json;
  const o = json as Record<string, unknown>;
  const identity = o.identity;
  let identityOut: { id?: string } | undefined;
  if (identity && typeof identity === "object") {
    const id = (identity as { id?: string }).id;
    identityOut = typeof id === "string" ? { id } : undefined;
  }
  const out: Record<string, unknown> = {};
  if (typeof o.active === "boolean") out.active = o.active;
  if (typeof o.authenticated_at === "string") out.authenticated_at = o.authenticated_at;
  if (typeof o.expires_at === "string") out.expires_at = o.expires_at;
  if (typeof o.id === "string") out.id = o.id;
  if (identityOut) out.identity = identityOut;
  return out;
}

/** Compare UTF-8 strings in constant time via SHA-256 digests (avoids `===` timing leak). */
function timingSafeEqualUtf8(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a, "utf8").digest();
  const hb = createHash("sha256").update(b, "utf8").digest();
  return ha.length === hb.length && timingSafeEqual(ha, hb);
}

export function verifyKratosWebhookSecret(headerValue: string | null): boolean {
  if (!WEBHOOK_SECRET) return false;
  if (headerValue == null || headerValue.length === 0) return false;
  return timingSafeEqualUtf8(headerValue, WEBHOOK_SECRET);
}

export type KratosTraitSyncResult =
  | { ok: true; mode: "synced" }
  | { ok: true; mode: "skipped_no_admin" }
  | { ok: false; mode: "failed"; error: string; status?: number };

/**
 * After EIP-191 wallet proof, optionally PATCH identity traits on the Kratos Admin API
 * (`wallet_address`, `wallet_verified_at` per `kratos/identity.schema.json`).
 * Set `KRATOS_ADMIN_URL` (e.g. http://127.0.0.1:4434) and `KRATOS_ADMIN_API_TOKEN`.
 */
export async function syncVerifiedWalletTraitsToKratos(opts: {
  identityId: string;
  walletAddress: string;
  walletVerifiedAt: string;
}): Promise<KratosTraitSyncResult> {
  if (!KRATOS_ADMIN_URL || !KRATOS_ADMIN_API_TOKEN) {
    return { ok: true, mode: "skipped_no_admin" };
  }
  const url = `${KRATOS_ADMIN_URL}/admin/identities/${encodeURIComponent(opts.identityId)}`;
  const auth = { Authorization: `Bearer ${KRATOS_ADMIN_API_TOKEN}` };
  try {
    const getRes = await fetch(url, {
      method: "GET",
      headers: { Accept: "application/json", ...auth },
    });
    if (!getRes.ok) {
      const t = await getRes.text();
      return {
        ok: false,
        mode: "failed",
        error: t.slice(0, 400),
        status: getRes.status,
      };
    }
    const identity = (await getRes.json()) as {
      schema_id?: string;
      traits?: Record<string, unknown>;
    };
    const prev =
      identity.traits && typeof identity.traits === "object" ? identity.traits : {};
    const traits = {
      ...prev,
      wallet_address: opts.walletAddress,
      wallet_verified_at: opts.walletVerifiedAt,
    };
    const patchBody: Record<string, unknown> = { traits };
    if (typeof identity.schema_id === "string") patchBody.schema_id = identity.schema_id;

    const patchRes = await fetch(url, {
      method: "PATCH",
      headers: { Accept: "application/json", "Content-Type": "application/json", ...auth },
      body: JSON.stringify(patchBody),
    });
    if (!patchRes.ok) {
      const t = await patchRes.text();
      return {
        ok: false,
        mode: "failed",
        error: t.slice(0, 400),
        status: patchRes.status,
      };
    }
    return { ok: true, mode: "synced" };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return { ok: false, mode: "failed", error: msg };
  }
}

/**
 * Resolve BFF proxy target for `ALL /v1/auth/kratos/*`.
 * Rejects scheme-relative and other URL forms that would leave `KRATOS_PUBLIC_URL`'s origin
 * (SSRF / open-proxy class; e.g. path `//evil.example/x` or `///evil.example`).
 */
export function resolveKratosProxyTarget(
  requestUrl: string,
  kratosPublicUrl: string,
): { ok: true; url: URL } | { ok: false } {
  const base = kratosPublicUrl.replace(/\/$/, "");
  const allowedOrigin = new URL(`${base}/`).origin;
  const incoming = new URL(requestUrl);
  const prefix = "/v1/auth/kratos";
  const suffix =
    incoming.pathname.length > prefix.length
      ? incoming.pathname.slice(prefix.length)
      : "/";
  const pathPart = suffix.startsWith("/") ? suffix : `/${suffix}`;
  const target = new URL(`${pathPart}${incoming.search}`, `${base}/`);
  if (target.origin !== allowedOrigin) {
    return { ok: false };
  }
  return { ok: true, url: target };
}

/**
 * Forward browser/app requests to Kratos public API (JSON self-service flows).
 * Path: /v1/auth/kratos/<kratos-path> → KRATOS_PUBLIC_URL/<kratos-path>
 */
export async function forwardRequestToKratos(request: Request): Promise<Response> {
  const resolved = resolveKratosProxyTarget(request.url, KRATOS_PUBLIC_URL);
  if (!resolved.ok) {
    return new Response(
      JSON.stringify({
        error: {
          code: "KRATOS_PROXY_BAD_PATH",
          message: "Invalid Kratos proxy path.",
        },
      }),
      { status: 400, headers: { "Content-Type": "application/json" } },
    );
  }
  const target = resolved.url;

  const headers = new Headers();
  for (const [k, v] of request.headers.entries()) {
    if (HOP_BY_HOP.has(k.toLowerCase())) continue;
    headers.set(k, v);
  }

  const init: RequestInit & { duplex?: "half" } = {
    method: request.method,
    headers,
    redirect: "manual",
  };
  if (request.method !== "GET" && request.method !== "HEAD") {
    init.body = request.body;
    init.duplex = "half";
  }

  return fetch(target, init);
}

import { Elysia } from "elysia";
import { eq, and, gt } from "drizzle-orm";
import { config } from "../config";
import { db } from "../db";
import { apiKeys } from "../db/schema";

function shouldSkip(path: string): boolean {
  if (path === "/health" || path.startsWith("/health/")) return true;
  if (path === "/docs" || path.startsWith("/docs/")) return true;
  /** MCP Streamable HTTP is mounted at `/mcp` (no trailing slash). */
  if (path === "/mcp" || path.startsWith("/mcp/")) return true;
  /** Kratos BFF + Solana read APIs: browser cookies / Kratos sessions, not `X-API-Key`. */
  if (path.startsWith("/v1/")) return true;
  /** Kratos webhooks use `X-Kratos-Webhook-Secret`, not platform API keys. */
  if (path.startsWith("/internal/kratos/")) return true;
  /** Notary ballots: API Key optional (accept Kratos cookie OR API Key + Bearer). */
  if (path.startsWith("/api/notary")) return true;
  return false;
}

/**
 * API key middleware.
 *
 * Validates X-API-Key header against:
 * 1. Static fallback key from env (API_KEY) — for dev/bootstrap
 * 2. Database api_keys table — for production (with expiry + active check)
 *
 * Skips: /health, /docs, /mcp, /v1/* (Kratos BFF + Solana helpers), /internal/kratos/*, /api/notary*
 */
export const apiKeyMiddleware = new Elysia({ name: "api-key" })
  .onRequest(async ({ request, set }) => {
    const url = new URL(request.url);
    if (shouldSkip(url.pathname)) return;

    const key = request.headers.get("x-api-key");
    if (!key) {
      return new Response(
        JSON.stringify({ error: "Missing X-API-Key header" }),
        { status: 401, headers: { "Content-Type": "application/json" } },
      );
    }

    // Check static fallback key (dev mode)
    if (key === config.apiKey) return;

    // Check database (fail closed if DB is unavailable or schema missing)
    const now = new Date();
    let found: { id: string } | undefined;
    try {
      [found] = await db
        .select({ id: apiKeys.id })
        .from(apiKeys)
        .where(and(eq(apiKeys.key, key), eq(apiKeys.isActive, true), gt(apiKeys.expiresAt, now)))
        .limit(1);
    } catch {
      return new Response(
        JSON.stringify({ error: "Invalid, expired, or revoked API key" }),
        { status: 401, headers: { "Content-Type": "application/json" } },
      );
    }

    if (!found) {
      return new Response(
        JSON.stringify({ error: "Invalid, expired, or revoked API key" }),
        { status: 401, headers: { "Content-Type": "application/json" } },
      );
    }

    // Update last used (fire and forget)
    db.update(apiKeys).set({ lastUsedAt: now }).where(eq(apiKeys.id, found.id)).catch(() => {});
  });

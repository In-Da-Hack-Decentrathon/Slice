import { Elysia } from "elysia";
import { eq, gt } from "drizzle-orm";
import { config } from "../config";
import { db } from "../db";
import { sessions, accounts } from "../db/schema";

function unauthorized(message: string) {
  return new Response(
    JSON.stringify({ error: message }),
    { status: 401, headers: { "Content-Type": "application/json" } },
  );
}

function forbidden(message: string) {
  return new Response(
    JSON.stringify({ error: message }),
    { status: 403, headers: { "Content-Type": "application/json" } },
  );
}

/**
 * Admin guard — Elysia plugin that protects routes so only platform admins can access them.
 *
 * Checks: Authorization Bearer token → session → account → email in ADMIN_EMAILS.
 * Requires both X-API-Key (from api-key middleware) AND admin Bearer token.
 */
export const adminGuard = new Elysia({ name: "admin-guard" })
  .onBeforeHandle(async ({ request }) => {
    const authHeader = request.headers.get("authorization");
    const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;

    if (!token) {
      return unauthorized("Authorization Bearer token required");
    }

    const now = new Date();
    const [session] = await db
      .select({ accountId: sessions.accountId })
      .from(sessions)
      .where(eq(sessions.token, token))
      .limit(1);

    if (!session) {
      return unauthorized("Invalid or expired session");
    }

    const [account] = await db
      .select({ email: accounts.email })
      .from(accounts)
      .where(eq(accounts.id, session.accountId))
      .limit(1);

    if (!account || !config.adminEmails.includes(account.email)) {
      return forbidden("Admin access required");
    }
  });

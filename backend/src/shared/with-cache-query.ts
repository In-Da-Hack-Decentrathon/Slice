import { Elysia, t } from "elysia";

/**
 * Elysia plugin that adds `withoutCache` flag from query param.
 *
 * Usage in routes:
 *   GET /api/v1/users/:wallet?withoutCache=true
 *
 * Access in handler:
 *   const { withoutCache } = query;
 */
export const cacheQuerySchema = {
  withoutCache: t.Optional(t.BooleanString()),
};

/**
 * Parse withoutCache query param. Returns true if "true".
 */
export function parseWithoutCache(query: Record<string, unknown>): boolean {
  return query.withoutCache === "true" || query.withoutCache === true;
}

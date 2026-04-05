import { config } from "../config";

/**
 * Determines if cached data is still fresh.
 *
 * Strategy:
 * - Data created/synced today → short TTL (CACHE_TTL_TODAY, default 60s)
 * - Older data → long TTL (CACHE_TTL, default 15min)
 * - withoutCache flag → always stale
 */
export function isCacheFresh(syncedAt: Date | null, opts?: { withoutCache?: boolean }): boolean {
  if (opts?.withoutCache) return false;
  if (!syncedAt) return false;

  const now = Date.now();
  const age = now - syncedAt.getTime();

  const isToday = isSameDay(syncedAt, new Date());
  const ttl = isToday ? config.cache.ttlToday : config.cache.ttl;

  return age < ttl;
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

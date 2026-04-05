import { describe, test, expect } from "bun:test";
import { isCacheFresh } from "./cache";

describe("isCacheFresh", () => {
  test("returns false when syncedAt is null", () => {
    expect(isCacheFresh(null)).toBe(false);
  });

  test("returns false when withoutCache is true", () => {
    expect(isCacheFresh(new Date(), { withoutCache: true })).toBe(false);
  });

  test("returns true for recently synced data", () => {
    const justNow = new Date(Date.now() - 1000); // 1 second ago
    expect(isCacheFresh(justNow)).toBe(true);
  });

  test("returns false for old synced data beyond TTL", () => {
    const longAgo = new Date(Date.now() - 20 * 60 * 1000); // 20 min ago
    expect(isCacheFresh(longAgo)).toBe(false);
  });

  test("today's data uses shorter TTL", () => {
    // 30 seconds ago — should be fresh with today's TTL (60s default)
    const recent = new Date(Date.now() - 30_000);
    expect(isCacheFresh(recent)).toBe(true);

    // 90 seconds ago — stale for today's TTL
    const slightlyOld = new Date(Date.now() - 90_000);
    expect(isCacheFresh(slightlyOld)).toBe(false);
  });
});

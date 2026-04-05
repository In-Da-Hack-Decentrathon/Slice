/**
 * Roles cookie parsing for IdP-backed notary claims.
 * Nitro route gates should call `requireNotarySession` from `./notaryGate` (roles cookie **or** demo sandbox cookies).
 */
import type { H3Event } from "h3";
import { getCookie } from "h3";

const COOKIE = "decentraphon.auth.roles";

export function readRolesFromCookie(event: H3Event): string[] {
  const raw = getCookie(event, COOKIE);
  if (!raw) return [];
  try {
    return decodeURIComponent(raw)
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  } catch {
    return [];
  }
}

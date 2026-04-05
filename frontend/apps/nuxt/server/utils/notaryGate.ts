import type { H3Event } from "h3";
import { createError, getCookie } from "h3";
import { readRolesFromCookie } from "./notaryCookieRoles";

const ROLE_COOKIE = "notary_demo_role";
const VIEWER_COOKIE = "notary_demo_nid";

export function getViewerNotaryId(event: H3Event): string | null {
  const nid = getCookie(event, VIEWER_COOKIE);
  return nid && nid.length > 0 ? nid : null;
}

/**
 * Notary-only Nitro handlers + `server/middleware/notary-html-guard.ts`:
 * `decentraphon.auth.roles` contains `notary`, or sandbox `notary_demo_role=notary` (demo session / picker).
 * Client route guard: `middleware/notary-guard.global.ts` — keep cookie semantics aligned.
 */
export function requireNotarySession(event: H3Event): void {
  if (readRolesFromCookie(event).includes("notary")) return;
  if (getCookie(event, ROLE_COOKIE) === "notary") return;
  throw createError({
    statusCode: 403,
    statusMessage: "Forbidden",
    message: "notary_role_required",
  });
}

export { ROLE_COOKIE, VIEWER_COOKIE };

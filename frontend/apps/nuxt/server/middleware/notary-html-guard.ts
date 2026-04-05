import { createError, getRequestURL } from "h3";
import { requireNotarySession } from "../utils/notaryGate";

/**
 * Block HTML navigations to /notary/* without a notary session (STA-94 §3, AC1/AC7).
 * API lives under /api/notary and enforces the same gate per handler.
 */
const EXEMPT = new Set(["/notary/demo", "/notary/forbidden"]);

export default defineEventHandler((event) => {
  const path = getRequestURL(event).pathname;
  if (!path.startsWith("/notary")) return;
  if (EXEMPT.has(path)) return;
  try {
    requireNotarySession(event);
  } catch {
    throw createError({ statusCode: 403, statusMessage: "Forbidden" });
  }
});

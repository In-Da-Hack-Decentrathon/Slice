import { readBody, setCookie } from "h3";
import { isNotaryDemoSessionAllowed } from "../../../utils/notaryDemoSessionGate";
import { ROLE_COOKIE, VIEWER_COOKIE } from "../../../utils/notaryGate";

const cookieBase = {
  path: "/",
  httpOnly: true,
  sameSite: "lax" as const,
};

/** Sandbox-only: set or clear demo notary cookies (no real auth). */
export default defineEventHandler(async (event) => {
  if (!isNotaryDemoSessionAllowed(event)) {
    throw createError({
      statusCode: 403,
      statusMessage: "Forbidden",
      message: "notary_demo_session_disabled",
      data: {
        hint:
          "Demo notary session is allowed only in Nitro dev, when NUXT_NOTARY_USE_MOCK=true (e.g. `npm run dev:e2e`), or when NUXT_NOTARY_ALLOW_DEMO_SESSION=true for explicit non-prod opt-in.",
      },
    });
  }
  const body = await readBody<{ role?: string; notaryId?: string }>(event);
  if (body.role === "notary") {
    if (!body.notaryId || typeof body.notaryId !== "string") {
      throw createError({ statusCode: 400, message: "notary_id_required" });
    }
    setCookie(event, ROLE_COOKIE, "notary", { ...cookieBase, maxAge: 60 * 60 * 24 * 7 });
    setCookie(event, VIEWER_COOKIE, body.notaryId, {
      ...cookieBase,
      maxAge: 60 * 60 * 24 * 7,
    });
    return { ok: true as const };
  }
  if (body.role === "regular" || body.role === "clear") {
    setCookie(event, ROLE_COOKIE, "", { ...cookieBase, maxAge: 0 });
    setCookie(event, VIEWER_COOKIE, "", { ...cookieBase, maxAge: 0 });
    return { ok: true as const };
  }
  throw createError({ statusCode: 400, message: "invalid_role" });
});

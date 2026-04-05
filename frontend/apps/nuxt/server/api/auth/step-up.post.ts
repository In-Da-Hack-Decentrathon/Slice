import { isAuthDemoTotpAllowed } from "../../utils/authDemoTotp";
import { proxyAuthJson, requireAuthUpstream } from "../../utils/authUpstream";

/**
 * Step-up (TOTP) — mock demo code when allowed, or proxy to backend.
 */
export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig();
  const mode = requireAuthUpstream(config);
  const body = await readBody<{ code?: string }>(event);

  if (mode === "proxy") {
    const origin = (config.auth?.backendOrigin ?? "").trim();
    return await proxyAuthJson(event, origin, "/api/auth/step-up", {
      method: "POST",
      body,
    });
  }

  if (!isAuthDemoTotpAllowed(event)) {
    return {
      ok: false as const,
      error: { id: "error.auth.demo_totp_disabled" },
    };
  }

  const code = body.code?.trim() ?? "";

  if (code === "123456") {
    return {
      ok: true as const,
      aal: "aal2" as const,
      validForSeconds: 900,
    };
  }

  return { ok: false as const, error: { id: "error.auth.invalid_totp" } };
});

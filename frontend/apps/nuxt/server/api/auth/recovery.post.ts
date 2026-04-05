import { proxyAuthJson, requireAuthUpstream } from "../../utils/authUpstream";

/** Recovery request — mock ack or proxy to backend. */
export default defineEventHandler(async (event) => {
  const body = await readBody<{ email?: string }>(event);
  const email = body.email?.trim() ?? "";

  if (!email) {
    return { ok: false as const, error: { id: "error.auth.email_required" } };
  }

  const config = useRuntimeConfig();
  const mode = requireAuthUpstream(config);
  if (mode === "proxy") {
    const origin = (config.auth?.backendOrigin ?? "").trim();
    return await proxyAuthJson(event, origin, "/api/auth/recovery", {
      method: "POST",
      body: { email },
    });
  }

  return { ok: true as const };
});

import { deriveMockRoles } from "../../utils/mockAuthRoles";
import { proxyAuthJson, requireAuthUpstream } from "../../utils/authUpstream";

/** BFF: registration (mock or proxy to backend). */
export default defineEventHandler(async (event) => {
  const body = await readBody<{ email?: string; password?: string }>(event);
  const email = body.email?.trim() ?? "";
  const password = body.password?.trim() ?? "";

  if (!email) {
    return { ok: false as const, error: { id: "error.auth.email_required" } };
  }
  if (!password) {
    return { ok: false as const, error: { id: "error.auth.password_required" } };
  }

  const config = useRuntimeConfig();
  const mode = requireAuthUpstream(config);
  if (mode === "proxy") {
    const origin = (config.auth?.backendOrigin ?? "").trim();
    return await proxyAuthJson(event, origin, "/api/auth/register", {
      method: "POST",
      body: { email, password },
    });
  }

  const roles = deriveMockRoles(email);

  return {
    ok: true as const,
    session: {
      identityId: `kratos:identity:new:${email.toLowerCase().replace(/[^a-z0-9@._+-]/g, "_")}`,
      email,
      aal: "aal1" as const,
      roles,
    },
  };
});

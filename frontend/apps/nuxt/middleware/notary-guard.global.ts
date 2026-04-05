/**
 * /notary/* requires either (1) IdP notary role + synced demo cookies, or (2) legacy
 * client-readable demo cookies from `/notary/demo`.
 */
export default defineNuxtRouteMiddleware(async (to) => {
  if (!to.path.startsWith("/notary")) return;
  const exempt = new Set(["/notary/forbidden", "/notary/demo"]);
  if (exempt.has(to.path)) return;

  const { isSignedIn, isNotary, session } = useAuthSession();

  if (isSignedIn.value && isNotary.value && session.value.identityId) {
    try {
      await syncNotaryDemoCookies(session.value.identityId, session.value.roles);
    } catch {
      /* hub/API may still 403 */
    }
    return;
  }

  const role = useCookie("notary_demo_role", {
    path: "/",
    sameSite: "lax",
    maxAge: 60 * 60 * 8,
  });
  if (role.value === "notary") return;

  return navigateTo("/notary/forbidden");
});

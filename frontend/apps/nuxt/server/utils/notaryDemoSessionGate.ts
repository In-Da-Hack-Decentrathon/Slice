import type { H3Event } from "h3";

/**
 * `/api/notary/demo/session` sets httpOnly sandbox cookies without IdP auth.
 * Allow only in Nitro dev, mock-notary mode (`dev:e2e`), or explicit non-prod opt-in.
 */
export function isNotaryDemoSessionAllowed(event: H3Event): boolean {
  if (import.meta.dev) return true;
  const config = useRuntimeConfig(event);
  if (config.notaryUseMock) return true;
  return config.notaryAllowDemoSession === true;
}

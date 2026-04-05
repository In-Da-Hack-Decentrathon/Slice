import type { H3Event } from "h3";

/**
 * Demo TOTP (`123456`) is allowed in Nitro dev (`nuxt dev`) only, unless
 * `NUXT_AUTH_ALLOW_DEMO_TOTP=true` is set (staging / explicit opt-in).
 * Production builds must not enable this without a deliberate env override.
 */
export function isAuthDemoTotpAllowed(event: H3Event): boolean {
  if (import.meta.dev) return true;
  const config = useRuntimeConfig(event);
  return config.auth?.allowDemoTotp === true;
}

// https://nuxt.com/docs/api/configuration/nuxt-config
const e2eDev = process.env.E2E_DEV === "1";
const notaryUseMockRaw = (process.env.NUXT_NOTARY_USE_MOCK ?? "").toLowerCase();
const notaryAllowDemoSessionRaw = (process.env.NUXT_NOTARY_ALLOW_DEMO_SESSION ?? "").toLowerCase();
const authUseMockRaw = (process.env.NUXT_AUTH_USE_MOCK_BFF ?? "").toLowerCase();

export default defineNuxtConfig({
  compatibilityDate: "2025-03-01",
  runtimeConfig: {
    auth: {
      /** Set `NUXT_AUTH_ALLOW_DEMO_TOTP=true` only for non-prod/staging; never in real prod. */
      allowDemoTotp: false,
      /**
       * Backend origin that serves the same `/api/auth/*` JSON contract (e.g. `http://127.0.0.1:8080`).
       * When empty and `useMockBff` is false, auth routes return 503 until configured.
       */
      backendOrigin: process.env.NUXT_AUTH_BACKEND_ORIGIN ?? "",
      /** When true, auth handlers use in-process mock logic (Playwright `dev:e2e`). */
      useMockBff:
        authUseMockRaw === "1" ||
        authUseMockRaw === "true" ||
        authUseMockRaw === "yes",
    },
    /** e.g. `http://127.0.0.1:8080/api/notary` — same path layout as this app’s `/api/notary/*` BFF. */
    notaryBackendBaseUrl: process.env.NUXT_NOTARY_BACKEND_BASE_URL ?? "",
    /** When true, notary routes use in-memory fixtures instead of `notaryBackendBaseUrl`. */
    notaryUseMock:
      notaryUseMockRaw === "1" ||
      notaryUseMockRaw === "true" ||
      notaryUseMockRaw === "yes",
    /** Set `NUXT_NOTARY_ALLOW_DEMO_SESSION=true` only for non-prod/staging; never in real prod. */
    notaryAllowDemoSession:
      notaryAllowDemoSessionRaw === "1" ||
      notaryAllowDemoSessionRaw === "true" ||
      notaryAllowDemoSessionRaw === "yes",
  },
  typescript: {
    strict: true,
    /** Off during Playwright `webServer` — avoids vite-plugin-checker/vue-tsc crashes on some Node/toolchain combos. Use `npm run typecheck` in CI. */
    typeCheck: !e2eDev,
  },
  routeRules: {
    "/": { ssr: false },
    "/onboarding": { ssr: false },
    "/auth/**": { ssr: false },
    "/notary/**": { ssr: false },
  },
});

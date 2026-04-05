import { defineConfig, devices } from "@playwright/test";

/** Minimal Linux runners often lack Chromium deps (e.g. libglib); API tests still validate the mock BFF. */
const skipBrowserE2e = process.env.PLAYWRIGHT_SKIP_BROWSER === "1";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:3000",
    trace: "on-first-retry",
  },
  webServer: {
    command: "npm run dev:e2e",
    url: "http://127.0.0.1:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
  projects: [
    {
      name: "api",
      testMatch: /auth-bff-api\.spec\.ts/,
      use: {
        baseURL: "http://127.0.0.1:3000",
      },
    },
    ...(skipBrowserE2e
      ? []
      : [
          {
            name: "chromium",
            testIgnore: /auth-bff-api\.spec\.ts/,
            use: { ...devices["Desktop Chrome"] },
          },
        ]),
  ],
});

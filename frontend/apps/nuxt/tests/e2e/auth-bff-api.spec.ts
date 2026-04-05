import { test, expect } from "@playwright/test";

/**
 * API-only smoke (no browser binary): mock BFF login + optional demo step-up.
 * Runs against Playwright `webServer` (`npm run dev:e2e`).
 */
test("mock auth BFF: login, demo-info, step-up when demo mode active", async ({
  request,
}) => {
  const loginRes = await request.post("/api/auth/login", {
    data: { email: "api-smoke@example.com", password: "x" },
  });
  expect(loginRes.ok()).toBeTruthy();
  const loginJson = (await loginRes.json()) as { ok?: boolean };
  expect(loginJson.ok).toBe(true);

  const demoRes = await request.get("/api/auth/demo-info");
  expect(demoRes.ok()).toBeTruthy();
  const demoJson = (await demoRes.json()) as { demoTotpActive?: boolean };

  if (!demoJson.demoTotpActive) {
    const blocked = await request.post("/api/auth/step-up", {
      data: { code: "123456" },
    });
    expect(blocked.ok()).toBeTruthy();
    const body = (await blocked.json()) as { ok?: boolean; error?: { id?: string } };
    expect(body.ok).toBe(false);
    expect(body.error?.id).toBe("error.auth.demo_totp_disabled");
    return;
  }

  const stepUp = await request.post("/api/auth/step-up", {
    data: { code: "123456" },
  });
  expect(stepUp.ok()).toBeTruthy();
  const stepJson = (await stepUp.json()) as { ok?: boolean; validForSeconds?: number };
  expect(stepJson.ok).toBe(true);
  expect(stepJson.validForSeconds).toBeGreaterThan(0);
});

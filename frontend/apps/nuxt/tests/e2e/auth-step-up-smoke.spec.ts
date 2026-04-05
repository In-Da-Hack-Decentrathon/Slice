import { test, expect } from "@playwright/test";

/**
 * Smoke: login → step-up redirect → demo TOTP → sensitive action (per CR/DevSecOps STA-89).
 * Requires `nuxt dev` (demo TOTP allowed via `import.meta.dev`).
 */
test("login, step-up with demo TOTP, then sensitive action succeeds", async ({
  page,
}) => {
  await page.goto("/");

  await page.getByRole("link", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/auth\/login/);

  await page.getByLabel(/email/i).fill("e2e-smoke@example.com");
  await page.getByLabel(/password/i).fill("not-used-mock");
  await page.getByTestId("auth-login-submit").click();

  await expect(page).toHaveURL("/");

  await page.getByTestId("sensitive-demo-cta").click();
  await expect(page).toHaveURL(/\/auth\/step-up/);

  await page.getByTestId("auth-step-up-code").fill("123456");
  await page.getByTestId("auth-step-up-submit").click();

  await expect(page).toHaveURL("/");

  await page.getByTestId("sensitive-demo-cta").click();
  await expect(page.getByTestId("sensitive-demo-success")).toBeVisible();
});

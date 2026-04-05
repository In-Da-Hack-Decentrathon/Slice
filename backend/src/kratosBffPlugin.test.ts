import { describe, test, expect, afterEach } from "bun:test";
import { Elysia } from "elysia";
import { kratosBffPlugin } from "./kratosBffPlugin";

describe("kratosBffPlugin", () => {
  afterEach(() => {
    delete process.env.KRATOS_ENABLED;
  });

  test("POST /internal/kratos/webhook rejects without secret", async () => {
    const app = new Elysia().use(kratosBffPlugin());
    const res = await app.handle(
      new Request("http://localhost/internal/kratos/webhook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      }),
    );
    expect(res.status).toBe(401);
  });

  test("ALL /v1/auth/kratos/* returns 503 when KRATOS_ENABLED=false", async () => {
    process.env.KRATOS_ENABLED = "false";
    const app = new Elysia().use(kratosBffPlugin());
    const res = await app.handle(
      new Request("http://localhost/v1/auth/kratos/sessions/whoami", { method: "GET" }),
    );
    expect(res.status).toBe(503);
    const j = (await res.json()) as { error?: { code?: string } };
    expect(j.error?.code).toBe("KRATOS_DISABLED");
  });
});

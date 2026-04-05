import { describe, test, expect } from "bun:test";
import { Elysia } from "elysia";
import { apiKeyMiddleware } from "./api-key.middleware";
import { config } from "../config";

const app = new Elysia()
  .use(apiKeyMiddleware)
  .get("/api/v1/test", () => ({ ok: true }))
  .get("/health", () => ({ status: "ok" }))
  .get("/docs", () => ({ docs: true }))
  .get("/mcp", () => ({ mcp: true }))
  .get("/v1/auth/session", () => ({ session: true }))
  .post("/internal/kratos/webhook", () => ({ ok: true }))
  .get("/api/notary/roster", () => ({ roster: true }));

describe("API Key Middleware", () => {
  test("rejects requests without API key", async () => {
    const res = await app.handle(new Request("http://localhost/api/v1/test"));
    expect(res.status).toBe(401);
    const json = await res.json();
    expect(json.error).toContain("X-API-Key");
  });

  test("rejects requests with wrong API key", async () => {
    const res = await app.handle(
      new Request("http://localhost/api/v1/test", {
        headers: { "X-API-Key": "wrong-key" },
      }),
    );
    expect(res.status).toBe(401);
  });

  test("allows requests with correct API key", async () => {
    const res = await app.handle(
      new Request("http://localhost/api/v1/test", {
        headers: { "X-API-Key": config.apiKey },
      }),
    );
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
  });

  test("skips /health without API key", async () => {
    const res = await app.handle(new Request("http://localhost/health"));
    expect(res.status).toBe(200);
  });

  test("skips /docs without API key", async () => {
    const res = await app.handle(new Request("http://localhost/docs"));
    expect(res.status).toBe(200);
  });

  test("skips /mcp without API key", async () => {
    const res = await app.handle(new Request("http://localhost/mcp"));
    expect(res.status).toBe(200);
  });

  test("skips /v1/* (Kratos BFF) without API key", async () => {
    const res = await app.handle(new Request("http://localhost/v1/auth/session"));
    expect(res.status).toBe(200);
  });

  test("skips /internal/kratos/webhook without API key", async () => {
    const res = await app.handle(
      new Request("http://localhost/internal/kratos/webhook", { method: "POST" }),
    );
    expect(res.status).toBe(200);
  });

  test("skips /api/notary/* without API key", async () => {
    const res = await app.handle(new Request("http://localhost/api/notary/roster"));
    expect(res.status).toBe(200);
  });
});

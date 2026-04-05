import { describe, expect, it } from "bun:test";
import { Elysia } from "elysia";
import { createIdentityService } from "../../identity";
import { createComplianceService } from "../services/compliance.service";
import { complianceRoutes } from "./compliance.routes";

describe("complianceRoutes", () => {
  const { service: identity } = createIdentityService("mock");
  const compliance = createComplianceService(identity);
  const app = new Elysia().use(complianceRoutes(compliance));

  it("GET /api/v1/compliance/config returns data", async () => {
    const res = await app.handle(new Request("http://localhost/api/v1/compliance/config"));
    expect(res.status).toBe(200);
    const json = (await res.json()) as { data: { schemaVersion: string } };
    expect(json.data.schemaVersion).toBe("1.0.0");
  });

  it("POST /api/v1/compliance/eligibility returns eligibility payload", async () => {
    const res = await app.handle(
      new Request("http://localhost/api/v1/compliance/eligibility", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ walletAddress: "any" }),
      }),
    );
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      data: { eligible: boolean; nextDisclosureId: string | null };
    };
    expect(json.data.eligible).toBe(false);
    expect(json.data.nextDisclosureId).toBe("risk_summary");
  });
});

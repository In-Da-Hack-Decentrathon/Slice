import { describe, expect, it, mock } from "bun:test";
import type { IdentityService } from "../../identity/services/identity.service";
import type { ComplianceConfig } from "../entities/compliance-config";
import { ComplianceService } from "./compliance.service";

function svc(kycValid: boolean, config?: ComplianceConfig) {
  const identity = {
    isKycValid: mock(() => Promise.resolve(kycValid)),
  } as unknown as IdentityService;
  return new ComplianceService(identity, config);
}

describe("ComplianceService", () => {
  it("returns default config", () => {
    const s = svc(false);
    const c = s.getConfig();
    expect(c.schemaVersion).toBe("1.0.0");
    expect(c.gates.some((g) => g.id === "identity_verified")).toBe(true);
  });

  it("is not eligible when KYC invalid", async () => {
    const s = svc(false);
    const r = await s.evaluateEligibility("W1");
    expect(r.eligible).toBe(false);
    expect(r.blockingGateIds).toContain("identity_verified");
    expect(r.reasons.some((x) => x.gateId === "identity_verified")).toBe(true);
    expect(r.satisfiedGateIds).toContain("terms_acknowledged");
  });

  it("is eligible when KYC valid", async () => {
    const s = svc(true);
    const r = await s.evaluateEligibility("W1");
    expect(r.eligible).toBe(true);
    expect(r.blockingGateIds.length).toBe(0);
  });

  it("nextDisclosureId sequences with completedDisclosureIds", async () => {
    const s = svc(false);
    let r = await s.evaluateEligibility("W1", { completedDisclosureIds: [] });
    expect(r.nextDisclosureId).toBe("risk_summary");

    r = await s.evaluateEligibility("W1", { completedDisclosureIds: ["risk_summary"] });
    expect(r.nextDisclosureId).toBe("data_and_privacy");

    r = await s.evaluateEligibility("W1", {
      completedDisclosureIds: ["risk_summary", "data_and_privacy"],
    });
    expect(r.nextDisclosureId).toBeNull();

    const s2 = svc(true);
    r = await s2.evaluateEligibility("W1", {
      completedDisclosureIds: ["risk_summary", "data_and_privacy"],
    });
    expect(r.nextDisclosureId).toBe("jurisdiction_note");
  });
});

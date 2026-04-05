import { api } from "@/lib/api/client";

export interface ComplianceGate {
  id: string;
  order: number;
  title: string;
  userMessage: string;
  checkType: "kyc_valid" | "none";
}

export interface ComplianceDisclosure {
  id: string;
  order: number;
  title: string;
  body: string;
}

export interface ComplianceFlowStep {
  id: string;
  order: number;
  label: string;
  requiresGates: string[];
}

export interface ComplianceConfig {
  schemaVersion: string;
  productId: string;
  gates: ComplianceGate[];
  disclosures: ComplianceDisclosure[];
  flowSteps: ComplianceFlowStep[];
}

export interface EligibilityResult {
  eligible: boolean;
  satisfiedGateIds: string[];
  blockingGateIds: string[];
  reasons: Array<{ gateId: string; message: string }>;
  nextDisclosureId: string | null;
}

export interface ComplianceRepository {
  getConfig(): Promise<ComplianceConfig>;
  evaluateEligibility(
    walletAddress: string,
    completedDisclosureIds: string[]
  ): Promise<EligibilityResult>;
}

export const complianceRepository: ComplianceRepository = {
  async getConfig() {
    return api.get("/api/v1/compliance/config");
  },
  async evaluateEligibility(walletAddress, completedDisclosureIds) {
    return api.post("/api/v1/compliance/eligibility", {
      walletAddress,
      completedDisclosureIds,
    });
  },
};

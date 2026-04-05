/**
 * Server-driven compliance surfacing (Story 4).
 * Shape is stable for FE migration from static `public/compliance/config.json`.
 */

export type ComplianceGateCheckType = "kyc_valid" | "none";

export interface ComplianceGate {
  id: string;
  order: number;
  title: string;
  /** Plain-language copy when this gate blocks progress */
  userMessage: string;
  checkType: ComplianceGateCheckType;
}

export interface ComplianceDisclosure {
  id: string;
  order: number;
  title: string;
  summary?: string;
  /** Plain-language body (FE may render as markdown) */
  body: string;
  /** Gate ids that must pass before this disclosure is shown */
  requiresGates?: string[];
}

export interface ComplianceFlowStep {
  id: string;
  order: number;
  label: string;
  /** Gates that must be satisfied to treat this step as complete (server checks only those with non-none checkType) */
  requiresGates: string[];
}

export interface ComplianceConfig {
  /** Bump when JSON shape changes; FE can cache-bust */
  schemaVersion: string;
  productId: string;
  gates: ComplianceGate[];
  disclosures: ComplianceDisclosure[];
  flowSteps: ComplianceFlowStep[];
}

export interface ComplianceEligibilityReason {
  gateId: string;
  message: string;
}

export interface ComplianceEligibilityResult {
  eligible: boolean;
  satisfiedGateIds: string[];
  blockingGateIds: string[];
  reasons: ComplianceEligibilityReason[];
  /** First disclosure in `order` the user should see given current gate satisfaction (null if none pending) */
  nextDisclosureId: string | null;
}

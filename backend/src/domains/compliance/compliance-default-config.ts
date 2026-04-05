import type { ComplianceConfig } from "./entities/compliance-config";

/** Default MVP policy; replace with DB or file-backed source when product needs runtime edits. */
export const DEFAULT_COMPLIANCE_CONFIG: ComplianceConfig = {
  schemaVersion: "1.0.0",
  productId: "slide",
  gates: [
    {
      id: "identity_verified",
      order: 10,
      title: "Identity verification",
      userMessage:
        "You need a valid identity verification (KYC) on file before you can use regulated parts of the product.",
      checkType: "kyc_valid",
    },
    {
      id: "terms_acknowledged",
      order: 20,
      title: "Terms & policies",
      userMessage: "Please review and acknowledge the required terms in the app to continue.",
      checkType: "none",
    },
  ],
  disclosures: [
    {
      id: "risk_summary",
      order: 1,
      title: "Platform risk summary",
      summary: "Key risks when using on-chain assets and agreements.",
      body:
        "Digital assets and smart-contract agreements can lose value, behave unexpectedly, or be irreversible. " +
        "Only proceed if you understand that transactions may be final and that verification and custody processes " +
        "depend on third parties and network conditions.",
      requiresGates: [],
    },
    {
      id: "data_and_privacy",
      order: 2,
      title: "Data & privacy",
      summary: "How we use wallet and verification data.",
      body:
        "We process wallet addresses, verification status, and operational logs to run the service and meet " +
        "compliance obligations. Do not share seed phrases or private keys. Contact support for data requests " +
        "where applicable.",
      requiresGates: [],
    },
    {
      id: "jurisdiction_note",
      order: 3,
      title: "Jurisdiction",
      summary: "Eligibility depends on your location and applicable law.",
      body:
        "Certain features may be unavailable where local law restricts digital-asset activity. You are responsible " +
        "for ensuring your use is lawful in your jurisdiction.",
      requiresGates: ["identity_verified"],
    },
  ],
  flowSteps: [
    { id: "disclosures", order: 1, label: "Disclosures", requiresGates: [] },
    { id: "kyc", order: 2, label: "Verify identity", requiresGates: ["identity_verified"] },
    { id: "terms", order: 3, label: "Accept terms", requiresGates: ["terms_acknowledged"] },
  ],
};

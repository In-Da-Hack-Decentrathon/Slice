export type ComplianceGateId = "mint" | "transfer" | "subscribe";

export interface ComplianceGateConfig {
  label: string;
  disclosure: {
    title: string;
    body: string;
  };
  ineligibilityMessage: string;
}

export interface ComplianceConfigFile {
  version: string;
  gates: Record<ComplianceGateId, ComplianceGateConfig>;
}

const CONFIG_URL = "/compliance/config.json";

export function useComplianceConfig() {
  const config = useState<ComplianceConfigFile | null>(
    "compliance-config",
    () => null,
  );
  const loadError = useState<string | null>(
    "compliance-config-error",
    () => null,
  );
  const pending = useState("compliance-config-pending", () => false);

  async function load() {
    if (import.meta.server) return;
    if (config.value) return;
    pending.value = true;
    loadError.value = null;
    try {
      const res = await fetch(CONFIG_URL, { cache: "no-store" });
      if (!res.ok) {
        throw new Error(`Failed to load compliance config (${res.status})`);
      }
      config.value = (await res.json()) as ComplianceConfigFile;
    } catch (e) {
      loadError.value =
        e instanceof Error ? e.message : "Unknown load error";
      config.value = null;
    } finally {
      pending.value = false;
    }
  }

  return { config, loadError, pending, load };
}

export function disclosureAckKey(
  gateId: ComplianceGateId,
  version: string,
): string {
  return `decentraphon_compliance_ack_${gateId}_${version}`;
}

export function readAck(gateId: ComplianceGateId, version: string): boolean {
  if (import.meta.server) return false;
  return sessionStorage.getItem(disclosureAckKey(gateId, version)) === "1";
}

export function writeAck(gateId: ComplianceGateId, version: string) {
  if (import.meta.server) return;
  sessionStorage.setItem(disclosureAckKey(gateId, version), "1");
}

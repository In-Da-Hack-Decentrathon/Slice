import type { IdentityService } from "../../identity/services/identity.service";
import type {
  ComplianceConfig,
  ComplianceEligibilityResult,
  ComplianceGate,
} from "../entities/compliance-config";
import { DEFAULT_COMPLIANCE_CONFIG } from "../compliance-default-config";

export class ComplianceService {
  constructor(
    private readonly identity: IdentityService,
    private readonly config: ComplianceConfig = DEFAULT_COMPLIANCE_CONFIG,
  ) {}

  getConfig(): ComplianceConfig {
    return this.config;
  }

  async evaluateEligibility(
    walletAddress: string,
    opts?: { completedDisclosureIds?: string[] },
  ): Promise<ComplianceEligibilityResult> {
    const gates = [...this.config.gates].sort((a, b) => a.order - b.order);
    const kycOk = await this.identity.isKycValid(walletAddress);

    const satisfiedGateIds: string[] = [];
    const blockingGateIds: string[] = [];
    const reasons: ComplianceEligibilityResult["reasons"] = [];

    for (const gate of gates) {
      const ok = await this.isGateSatisfied(gate, kycOk);
      if (ok) {
        satisfiedGateIds.push(gate.id);
      } else {
        blockingGateIds.push(gate.id);
        reasons.push({ gateId: gate.id, message: gate.userMessage });
      }
    }

    const completed = new Set(opts?.completedDisclosureIds ?? []);
    const nextDisclosureId = this.pickNextDisclosureId(satisfiedGateIds, completed);

    return {
      eligible: blockingGateIds.length === 0,
      satisfiedGateIds,
      blockingGateIds,
      reasons,
      nextDisclosureId,
    };
  }

  private async isGateSatisfied(gate: ComplianceGate, kycOk: boolean): Promise<boolean> {
    if (gate.checkType === "none") return true;
    if (gate.checkType === "kyc_valid") return kycOk;
    return false;
  }

  /**
   * First disclosure in display order whose `requiresGates` are all satisfied and
   * which is not already in `completed` (FE tracks acknowledged disclosures locally).
   */
  private pickNextDisclosureId(
    satisfiedGateIds: string[],
    completed: Set<string>,
  ): string | null {
    const satisfied = new Set(satisfiedGateIds);
    const list = [...this.config.disclosures].sort((a, b) => a.order - b.order);
    for (const d of list) {
      if (completed.has(d.id)) continue;
      const reqs = d.requiresGates ?? [];
      const allMet = reqs.every((id) => satisfied.has(id));
      if (allMet) return d.id;
    }
    return null;
  }
}

export function createComplianceService(identity: IdentityService): ComplianceService {
  return new ComplianceService(identity);
}

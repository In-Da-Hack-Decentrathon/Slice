import type { KycProvider } from "../../../shared/types";
import type { IKycProvider, KycVerificationResult } from "./provider";

/**
 * Placeholder provider for KYC integrations that are not yet implemented.
 * Returns "coming soon" responses.
 */
export class ComingSoonProvider implements IKycProvider {
  readonly provider: KycProvider;
  readonly name: string;
  readonly enabled = false;

  constructor(provider: KycProvider, name: string) {
    this.provider = provider;
    this.name = name;
  }

  async createSession(): Promise<{ sessionUrl: string }> {
    throw new Error(`${this.name} KYC integration coming soon`);
  }

  async handleWebhook(): Promise<KycVerificationResult> {
    throw new Error(`${this.name} KYC webhook not implemented yet`);
  }
}

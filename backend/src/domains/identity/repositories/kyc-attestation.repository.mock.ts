import type { IKycAttestationRepository } from "./kyc-attestation.repository";
import type { KycAttestation } from "../entities/kyc-attestation";
import type { KycProvider } from "../../../shared/types";

export class InMemoryKycAttestationRepository implements IKycAttestationRepository {
  private attestations = new Map<string, KycAttestation>();

  private key(wallet: string, provider: KycProvider): string {
    return `${wallet}:${provider}`;
  }

  async findByWallet(wallet: string): Promise<KycAttestation[]> {
    return [...this.attestations.values()].filter((a) => a.wallet === wallet);
  }

  async findByWalletAndProvider(wallet: string, provider: KycProvider): Promise<KycAttestation | null> {
    return this.attestations.get(this.key(wallet, provider)) ?? null;
  }

  async save(attestation: KycAttestation): Promise<void> {
    this.attestations.set(this.key(attestation.wallet, attestation.provider), { ...attestation });
  }

  async revoke(wallet: string, provider: KycProvider): Promise<void> {
    const attestation = this.attestations.get(this.key(wallet, provider));
    if (attestation) {
      attestation.isValid = false;
    }
  }
}

import type { KycAttestation } from "../entities/kyc-attestation";
import type { KycProvider } from "../../../shared/types";

export interface IKycAttestationRepository {
  findByWallet(wallet: string): Promise<KycAttestation[]>;
  findByWalletAndProvider(wallet: string, provider: KycProvider): Promise<KycAttestation | null>;
  save(attestation: KycAttestation): Promise<void>;
  revoke(wallet: string, provider: KycProvider): Promise<void>;
}

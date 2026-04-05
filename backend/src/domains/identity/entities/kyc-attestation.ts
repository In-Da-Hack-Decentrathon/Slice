import type { KycProvider } from "../../../shared/types";

export interface KycAttestation {
  wallet: string;
  provider: KycProvider;
  statusHash: string; // keccak256(provider + user_id + salt)
  verifiedAt: Date;
  expiresAt: Date;
  isValid: boolean;
}

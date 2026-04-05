import type { KycProvider } from "../../../shared/types";

export interface KycVerificationResult {
  provider: KycProvider;
  userId: string; // provider's user ID
  name: string; // verified full name
  statusHash: string; // keccak256(provider + userId + salt)
  expiresAt: Date;
}

export interface IKycProvider {
  readonly provider: KycProvider;
  readonly name: string;
  readonly enabled: boolean;

  /**
   * Create a verification session / link for the user.
   * Returns a URL or token the frontend uses to start KYC.
   */
  createSession(walletAddress: string, email: string): Promise<{ sessionUrl: string }>;

  /**
   * Verify a webhook callback from the provider.
   * Returns verification result if user passed.
   */
  handleWebhook(payload: unknown): Promise<KycVerificationResult>;
}

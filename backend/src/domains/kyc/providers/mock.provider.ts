import { KycProvider } from "../../../shared/types";
import type { IKycProvider, KycVerificationResult } from "./provider";

/**
 * Mock KYC provider for devnet/testing.
 * Instantly approves any user with fake identity data.
 * Rejected on mainnet by Router (KycProvider::Mock check).
 */
export class MockKycProvider implements IKycProvider {
  readonly provider = KycProvider.Mock;
  readonly name = "Mock (Devnet)";
  readonly enabled = true;

  async createSession(walletAddress: string, _email: string): Promise<{ sessionUrl: string }> {
    // No real KYC — return a fake "already verified" URL
    return { sessionUrl: `mock://verified?wallet=${walletAddress}` };
  }

  async handleWebhook(payload: unknown): Promise<KycVerificationResult> {
    const data = payload as { walletAddress: string; name?: string };
    const name = data.name ?? `MockUser_${Date.now()}`;
    const userId = `mock_${crypto.randomUUID().slice(0, 8)}`;
    const salt = crypto.randomUUID();

    return {
      provider: KycProvider.Mock,
      userId,
      name,
      statusHash: `0x${Buffer.from(`mock:${userId}:${salt}`).toString("hex").slice(0, 64)}`,
      expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year
    };
  }
}

import type { VerificationRequest } from "../entities/verification-request";
import type { ReviewStatus } from "../../../shared/types";

export interface IVerificationRequestRepository {
  save(request: VerificationRequest): Promise<void>;
  findById(id: string): Promise<VerificationRequest | null>;
  findByAssetId(assetId: string): Promise<VerificationRequest[]>;
  findByVerifier(verifierWallet: string, status?: ReviewStatus): Promise<VerificationRequest[]>;
  updateStatus(id: string, status: ReviewStatus, notes?: string | null): Promise<void>;
}

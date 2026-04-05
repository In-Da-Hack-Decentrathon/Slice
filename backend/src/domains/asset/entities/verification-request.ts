import type { ReviewStatus } from "../../../shared/types";

export interface VerificationRequest {
  id: string;
  assetId: string;
  requesterWallet: string;
  verifierWallet: string;
  status: ReviewStatus;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

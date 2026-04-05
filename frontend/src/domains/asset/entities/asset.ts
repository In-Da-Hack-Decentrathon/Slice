export type AssetStatus =
  | "pending_verification"
  | "notary_pre_check"
  | "verified"
  | "pending_evaluation"
  | "evaluated"
  | "funding"
  | "in_legal_pool"
  | "legal_processing"
  | "legally_bound"
  | "notary_post_check"
  | "fractionalized"
  | "dissolved"
  | "cancelled"
  | "locked_in_contract";

export type PublicationStatus = "draft" | "published";

export type ReviewStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "signed_on_chain";

export interface Asset {
  assetId: string;
  definitionId: string;
  description: string;
  currentOwner: string;
  originalOwner: string;
  status: AssetStatus;
  publicationStatus: PublicationStatus;
  photos: string[];
  characteristics: Record<string, string>;
  verificationCount: number;
  verificationThreshold: number;
  createdAt: string;
  updatedAt: string;
  // V2 fields (present after Verified status)
  evaluationCount?: number;
  evaluationThreshold?: number;
  minimumPrice?: number;
  vault?: string | null;
  fractionMint?: string | null;
  totalSupply?: number;
  minFractionHolders?: number;
  fundingTarget?: number;
  lawyer?: string | null;
  legalDeadline?: string | null;
  spvDocumentHash?: string | null;
}

/** Lightweight asset preview embedded in auction/market responses */
export interface AssetPreview {
  assetId: string;
  description: string;
  status: AssetStatus;
  photos: string[];
  characteristics: Record<string, string>;
  currentOwner: string;
}

export interface AssetVerification {
  assetId: string;
  verifierWallet: string;
  verifierNameHash: string;
  publicKeyUsed: string;
  signature: string;
  index: number;
  createdAt: string;
}

export interface VerificationRequest {
  id: string;
  assetId: string;
  requesterWallet: string;
  verifierWallet: string;
  status: ReviewStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

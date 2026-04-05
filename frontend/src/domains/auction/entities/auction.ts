import type { AssetPreview } from "@/domains/asset/entities/asset";

export type CampaignStatus =
  | "open"
  | "funded"
  | "failed"
  | "settled"
  | "cancelled";

export interface FundingCampaign {
  assetId: string;
  status: CampaignStatus;
  endTime: string;
  fundingTarget: number;
  totalRaised: number;
  paymentMint: string;
  asset?: AssetPreview;
}

export type BuyoutStatus =
  | "proposed"
  | "accepted"
  | "rejected"
  | "executed"
  | "expired";

export interface BuyoutAuction {
  assetId: string;
  buyoutId: string;
  proposer: string;
  offerPerToken: number;
  voteDeadline: string;
  quorumBps: number;
  acceptWeighted: number;
  rejectWeighted: number;
  status: BuyoutStatus;
  asset?: AssetPreview;
}

export interface InvestorDeposit {
  investor: string;
  amount: number;
  createdAt: string;
}

export interface BuyoutVote {
  voter: string;
  approve: boolean;
  weight: number;
  createdAt: string;
}

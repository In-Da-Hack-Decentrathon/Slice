import type { CampaignStatus } from "../../../shared/types";

export interface FundingCampaign {
  assetId: string;
  status: CampaignStatus;
  endTime: Date;
  fundingTarget: number;
  totalRaised: number;
  paymentMint: string;
}

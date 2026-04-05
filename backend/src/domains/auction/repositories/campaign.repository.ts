import type { FundingCampaign } from "../entities/funding-campaign";
import type { InvestorDeposit } from "../entities/investor-deposit";
import type { CampaignStatus } from "../../../shared/types";
import type { PaginationParams } from "../../../shared/pagination";

export interface ICampaignRepository {
  getCampaign(assetId: string): Promise<FundingCampaign | null>;
  findAll(filter?: { status?: CampaignStatus }, pagination?: PaginationParams): Promise<{ campaigns: FundingCampaign[]; total: number }>;
  getDeposit(assetId: string, investor: string): Promise<InvestorDeposit | null>;
  createCampaign(assetId: string, endTime: Date, paymentMint: string): Promise<FundingCampaign>;
  invest(assetId: string, investor: string, amount: number): Promise<void>;
  closeFunding(assetId: string): Promise<void>;
  refundInvestor(assetId: string, investor: string): Promise<void>;
  listInvestors(assetId: string): Promise<InvestorDeposit[]>;
}

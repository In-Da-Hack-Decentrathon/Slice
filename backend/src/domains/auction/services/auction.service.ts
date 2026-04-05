import type { ICampaignRepository } from "../repositories/campaign.repository";
import type { IBuyoutRepository } from "../repositories/buyout.repository";
import type { FundingCampaign } from "../entities/funding-campaign";
import type { InvestorDeposit } from "../entities/investor-deposit";
import type { BuyoutAuction } from "../entities/buyout-auction";
import type { BuyoutVote } from "../entities/buyout-vote";
import type { CampaignStatus, BuyoutStatus } from "../../../shared/types";
import { NotFoundError } from "../../../shared/errors";
import type { PaginationParams, PaginatedResult } from "../../../shared/pagination";

export class AuctionService {
  constructor(
    private campaignRepo: ICampaignRepository,
    private buyoutRepo: IBuyoutRepository,
  ) {}

  // Campaigns
  async createCampaign(assetId: string, endTime: Date, paymentMint: string): Promise<FundingCampaign> {
    return this.campaignRepo.createCampaign(assetId, endTime, paymentMint);
  }

  async invest(assetId: string, investor: string, amount: number): Promise<void> {
    await this.campaignRepo.invest(assetId, investor, amount);
  }

  async closeFunding(assetId: string): Promise<void> {
    await this.campaignRepo.closeFunding(assetId);
  }

  async refundInvestor(assetId: string, investor: string): Promise<void> {
    await this.campaignRepo.refundInvestor(assetId, investor);
  }

  async getCampaign(assetId: string): Promise<FundingCampaign> {
    const c = await this.campaignRepo.getCampaign(assetId);
    if (!c) throw new NotFoundError("FundingCampaign", assetId);
    return c;
  }

  async listInvestors(assetId: string): Promise<InvestorDeposit[]> {
    return this.campaignRepo.listInvestors(assetId);
  }

  async getDeposit(assetId: string, investor: string): Promise<InvestorDeposit> {
    const d = await this.campaignRepo.getDeposit(assetId, investor);
    if (!d) throw new NotFoundError("InvestorDeposit", `${assetId}:${investor}`);
    return d;
  }

  // Buyouts
  async proposeBuyout(
    assetId: string,
    buyoutId: string,
    offerPerToken: number,
    voteDeadline: Date,
    quorumBps: number,
    paymentMint: string,
  ): Promise<BuyoutAuction> {
    return this.buyoutRepo.proposeBuyout(assetId, buyoutId, offerPerToken, voteDeadline, quorumBps, paymentMint);
  }

  async voteBuyout(assetId: string, buyoutId: string, voter: string, approve: boolean): Promise<void> {
    await this.buyoutRepo.voteBuyout(assetId, buyoutId, voter, approve);
  }

  async finalizeBuyout(assetId: string, buyoutId: string): Promise<void> {
    await this.buyoutRepo.finalizeBuyout(assetId, buyoutId);
  }

  async getBuyout(assetId: string, buyoutId: string): Promise<BuyoutAuction> {
    const b = await this.buyoutRepo.getBuyout(assetId, buyoutId);
    if (!b) throw new NotFoundError("BuyoutAuction", `${assetId}:${buyoutId}`);
    return b;
  }

  async listVotes(assetId: string, buyoutId: string): Promise<BuyoutVote[]> {
    return this.buyoutRepo.listVotes(assetId, buyoutId);
  }

  async getVote(assetId: string, buyoutId: string, voter: string): Promise<BuyoutVote> {
    const v = await this.buyoutRepo.getVote(assetId, buyoutId, voter);
    if (!v) throw new NotFoundError("BuyoutVote", `${assetId}:${buyoutId}:${voter}`);
    return v;
  }

  async listCampaigns(
    filter?: { status?: CampaignStatus },
    pagination?: PaginationParams,
  ): Promise<PaginatedResult<FundingCampaign>> {
    const { campaigns, total } = await this.campaignRepo.findAll(filter, pagination);
    return {
      items: campaigns,
      total,
      limit: pagination?.limit ?? total,
      offset: pagination?.offset ?? 0,
      hasMore: pagination ? pagination.offset + pagination.limit < total : false,
    };
  }

  async listBuyouts(
    filter?: { status?: BuyoutStatus; assetId?: string },
    pagination?: PaginationParams,
  ): Promise<PaginatedResult<BuyoutAuction>> {
    const { buyouts, total } = await this.buyoutRepo.findAll(filter, pagination);
    return {
      items: buyouts,
      total,
      limit: pagination?.limit ?? total,
      offset: pagination?.offset ?? 0,
      hasMore: pagination ? pagination.offset + pagination.limit < total : false,
    };
  }
}

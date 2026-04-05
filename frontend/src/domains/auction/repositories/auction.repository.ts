import { api } from "@/lib/api/client";
import type { FundingCampaign, BuyoutAuction, InvestorDeposit, BuyoutVote, CampaignStatus, BuyoutStatus } from "../entities/auction";
import type { PaginatedResponse, PaginationParams } from "@/shared/types";

export interface AuctionRepository {
  // --- Funding Campaigns ---

  /** List funding campaigns (paginated) */
  listCampaigns(params?: PaginationParams & { status?: CampaignStatus }): Promise<PaginatedResponse<FundingCampaign>>;

  /** List buyout proposals (paginated) */
  listBuyouts(params?: PaginationParams & { status?: BuyoutStatus; assetId?: string }): Promise<PaginatedResponse<BuyoutAuction>>;

  /** Create funding campaign (Oracle) */
  createCampaign(input: {
    assetId: string;
    endTime: string;
    paymentMint: string;
  }): Promise<FundingCampaign>;

  /** Invest in a campaign */
  invest(assetId: string, input: {
    investor: string;
    amount: number;
  }): Promise<FundingCampaign>;

  /** Close funding campaign (Oracle) */
  closeCampaign(assetId: string): Promise<FundingCampaign>;

  /** Refund investor (failed/cancelled campaign) */
  refund(assetId: string, input: { investor: string }): Promise<{ ok: true }>;

  /** Get campaign details */
  getCampaign(assetId: string): Promise<FundingCampaign>;

  // --- Buyout Auctions ---

  /** Propose buyout */
  proposeBuyout(input: {
    assetId: string;
    buyoutId: string;
    offerPerToken: number;
    voteDeadline: string;
    quorumBps: number;
    paymentMint: string;
  }): Promise<BuyoutAuction>;

  /** Vote on buyout (token holder) */
  voteBuyout(
    assetId: string,
    buyoutId: string,
    input: { voter: string; approve: boolean },
  ): Promise<{ ok: true }>;

  /** Finalize buyout (Oracle) */
  finalizeBuyout(assetId: string, buyoutId: string): Promise<BuyoutAuction>;

  /** Get buyout details */
  getBuyout(assetId: string, buyoutId: string): Promise<BuyoutAuction>;

  /** List investor deposits for a campaign */
  listInvestors(assetId: string): Promise<InvestorDeposit[]>;

  /** List buyout votes */
  listBuyoutVotes(assetId: string, buyoutId: string): Promise<BuyoutVote[]>;
}

export const auctionRepository: AuctionRepository = {
  async listCampaigns(params) {
    return api.getPaginated("/api/v1/auctions/campaigns", params);
  },
  async listBuyouts(params) {
    return api.getPaginated("/api/v1/auctions/buyouts", params);
  },
  async createCampaign(input) {
    return api.post("/api/v1/auctions/campaigns", input);
  },
  async invest(assetId, input) {
    return api.post(`/api/v1/auctions/campaigns/${encodeURIComponent(assetId)}/invest`, input);
  },
  async closeCampaign(assetId) {
    return api.post(`/api/v1/auctions/campaigns/${encodeURIComponent(assetId)}/close`);
  },
  async refund(assetId, input) {
    return api.post(`/api/v1/auctions/campaigns/${encodeURIComponent(assetId)}/refund`, input);
  },
  async getCampaign(assetId) {
    return api.get(`/api/v1/auctions/campaigns/${encodeURIComponent(assetId)}`);
  },
  async proposeBuyout(input) {
    return api.post("/api/v1/auctions/buyouts", input);
  },
  async voteBuyout(assetId, buyoutId, input) {
    return api.post(
      `/api/v1/auctions/buyouts/${encodeURIComponent(assetId)}/${encodeURIComponent(buyoutId)}/vote`,
      input,
    );
  },
  async finalizeBuyout(assetId, buyoutId) {
    return api.post(
      `/api/v1/auctions/buyouts/${encodeURIComponent(assetId)}/${encodeURIComponent(buyoutId)}/finalize`,
    );
  },
  async getBuyout(assetId, buyoutId) {
    return api.get(
      `/api/v1/auctions/buyouts/${encodeURIComponent(assetId)}/${encodeURIComponent(buyoutId)}`,
    );
  },
  async listInvestors(assetId) {
    return api.get(`/api/v1/auctions/campaigns/${encodeURIComponent(assetId)}/investors`);
  },
  async listBuyoutVotes(assetId, buyoutId) {
    return api.get(
      `/api/v1/auctions/buyouts/${encodeURIComponent(assetId)}/${encodeURIComponent(buyoutId)}/votes`,
    );
  },
};

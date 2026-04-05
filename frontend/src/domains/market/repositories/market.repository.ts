import { api } from "@/lib/api/client";
import type { MarketConfig, SettlementBatch } from "../entities/market";
import type { PaginatedResponse, PaginationParams } from "@/shared/types";

export interface MarketRepository {
  /** List markets (paginated) */
  list(params?: PaginationParams & { paused?: boolean }): Promise<PaginatedResponse<MarketConfig>>;

  /** Initialize market (Oracle) */
  initialize(input: {
    fractionMint: string;
    assetId: string;
    quoteMint: string;
    settlementAuthority: string;
  }): Promise<MarketConfig>;

  /** Settle a trade batch (Settlement Authority) */
  settle(fractionMint: string, input: {
    batchId: string;
    tradesCount: number;
    totalVolume: number;
  }): Promise<SettlementBatch>;

  /** Pause or unpause market */
  setPaused(fractionMint: string, paused: boolean): Promise<MarketConfig>;

  /** Get market config */
  getConfig(fractionMint: string): Promise<MarketConfig>;

  /** Get settlement batch */
  getSettlement(fractionMint: string, batchId: string): Promise<SettlementBatch>;
}

export const marketRepository: MarketRepository = {
  async list(params) {
    return api.getPaginated("/api/v1/markets", params);
  },
  async initialize(input) {
    return api.post("/api/v1/markets", input);
  },
  async settle(fractionMint, input) {
    return api.post(`/api/v1/markets/${encodeURIComponent(fractionMint)}/settle`, input);
  },
  async setPaused(fractionMint, paused) {
    return api.post(`/api/v1/markets/${encodeURIComponent(fractionMint)}/pause`, { paused });
  },
  async getConfig(fractionMint) {
    return api.get(`/api/v1/markets/${encodeURIComponent(fractionMint)}`);
  },
  async getSettlement(fractionMint, batchId) {
    return api.get(
      `/api/v1/markets/${encodeURIComponent(fractionMint)}/settlements/${encodeURIComponent(batchId)}`,
    );
  },
};

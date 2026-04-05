import type { IMarketRepository } from "../repositories/market.repository";
import type { MarketConfig } from "../entities/market-config";
import type { SettlementBatch } from "../entities/settlement-batch";
import { NotFoundError } from "../../../shared/errors";
import type { PaginationParams, PaginatedResult } from "../../../shared/pagination";

export class MarketService {
  constructor(private repo: IMarketRepository) {}

  async initializeMarket(
    fractionMint: string,
    assetId: string,
    quoteMint: string,
    settlementAuthority: string,
  ): Promise<MarketConfig> {
    return this.repo.initializeMarket(fractionMint, assetId, quoteMint, settlementAuthority);
  }

  async settleTrades(
    fractionMint: string,
    batchId: string,
    tradesCount: number,
    totalVolume: number,
  ): Promise<void> {
    await this.repo.settleTrades(fractionMint, batchId, tradesCount, totalVolume);
  }

  async pauseMarket(fractionMint: string, paused: boolean): Promise<void> {
    await this.repo.pauseMarket(fractionMint, paused);
  }

  async getMarketConfig(fractionMint: string): Promise<MarketConfig> {
    const config = await this.repo.getMarketConfig(fractionMint);
    if (!config) throw new NotFoundError("MarketConfig", fractionMint);
    return config;
  }

  async getSettlementBatch(fractionMint: string, batchId: string): Promise<SettlementBatch> {
    const batch = await this.repo.getSettlementBatch(fractionMint, batchId);
    if (!batch) throw new NotFoundError("SettlementBatch", `${fractionMint}:${batchId}`);
    return batch;
  }

  async listMarkets(
    filter?: { paused?: boolean },
    pagination?: PaginationParams,
  ): Promise<PaginatedResult<MarketConfig>> {
    const { markets, total } = await this.repo.findAll(filter, pagination);
    return {
      items: markets,
      total,
      limit: pagination?.limit ?? total,
      offset: pagination?.offset ?? 0,
      hasMore: pagination ? pagination.offset + pagination.limit < total : false,
    };
  }
}

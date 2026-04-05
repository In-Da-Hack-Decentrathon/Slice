import type { IMarketRepository } from "./market.repository";
import type { MarketConfig } from "../entities/market-config";
import type { SettlementBatch } from "../entities/settlement-batch";
import { SettlementStatus } from "../../../shared/types";
import { type PaginationParams, paginate } from "../../../shared/pagination";

export class InMemoryMarketRepository implements IMarketRepository {
  private configs = new Map<string, MarketConfig>();
  private batches = new Map<string, SettlementBatch>();

  async initializeMarket(
    fractionMint: string,
    assetId: string,
    quoteMint: string,
    settlementAuthority: string,
  ): Promise<MarketConfig> {
    const config: MarketConfig = {
      fractionMint,
      assetId,
      quoteMint,
      settlementAuthority,
      paused: false,
    };
    this.configs.set(fractionMint, config);
    return config;
  }

  async settleTrades(
    fractionMint: string,
    batchId: string,
    tradesCount: number,
    totalVolume: number,
  ): Promise<void> {
    const batch: SettlementBatch = {
      fractionMint,
      batchId,
      status: SettlementStatus.Settled,
      tradesCount,
      totalVolume,
    };
    this.batches.set(`${fractionMint}:${batchId}`, batch);
  }

  async pauseMarket(fractionMint: string, paused: boolean): Promise<void> {
    const config = this.configs.get(fractionMint);
    if (config) {
      config.paused = paused;
    }
  }

  async findAll(
    filter?: { paused?: boolean },
    pagination?: PaginationParams,
  ): Promise<{ markets: MarketConfig[]; total: number }> {
    let markets = Array.from(this.configs.values());
    if (filter?.paused !== undefined) {
      markets = markets.filter((m) => m.paused === filter.paused);
    }
    if (!pagination) return { markets, total: markets.length };
    const result = paginate(markets, pagination);
    return { markets: result.items, total: result.total };
  }

  async getMarketConfig(fractionMint: string): Promise<MarketConfig | null> {
    return this.configs.get(fractionMint) ?? null;
  }

  async getSettlementBatch(fractionMint: string, batchId: string): Promise<SettlementBatch | null> {
    return this.batches.get(`${fractionMint}:${batchId}`) ?? null;
  }

  /** Direct insert for seeding (no async overhead). */
  seed(config: MarketConfig): void {
    this.configs.set(config.fractionMint, config);
  }

  seedBatch(batch: SettlementBatch): void {
    this.batches.set(`${batch.fractionMint}:${batch.batchId}`, batch);
  }
}

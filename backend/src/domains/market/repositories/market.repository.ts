import type { MarketConfig } from "../entities/market-config";
import type { SettlementBatch } from "../entities/settlement-batch";
import type { PaginationParams } from "../../../shared/pagination";

export interface IMarketRepository {
  initializeMarket(fractionMint: string, assetId: string, quoteMint: string, settlementAuthority: string): Promise<MarketConfig>;
  findAll(filter?: { paused?: boolean }, pagination?: PaginationParams): Promise<{ markets: MarketConfig[]; total: number }>;
  settleTrades(fractionMint: string, batchId: string, tradesCount: number, totalVolume: number): Promise<void>;
  pauseMarket(fractionMint: string, paused: boolean): Promise<void>;
  getMarketConfig(fractionMint: string): Promise<MarketConfig | null>;
  getSettlementBatch(fractionMint: string, batchId: string): Promise<SettlementBatch | null>;
}

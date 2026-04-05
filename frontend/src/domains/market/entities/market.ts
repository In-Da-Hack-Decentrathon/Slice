import type { AssetPreview } from "@/domains/asset/entities/asset";

export type SettlementStatus = "pending" | "settled" | "failed";

export interface MarketConfig {
  fractionMint: string;
  assetId: string;
  quoteMint: string;
  settlementAuthority: string;
  paused: boolean;
  asset?: AssetPreview;
}

export interface SettlementBatch {
  batchId: string;
  fractionMint: string;
  tradesCount: number;
  totalVolume: number;
  status: SettlementStatus;
  settledAt?: string;
}

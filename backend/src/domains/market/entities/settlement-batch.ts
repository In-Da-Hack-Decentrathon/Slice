import type { SettlementStatus } from "../../../shared/types";

export interface SettlementBatch {
  fractionMint: string;
  batchId: string;
  status: SettlementStatus;
  tradesCount: number;
  totalVolume: number;
}

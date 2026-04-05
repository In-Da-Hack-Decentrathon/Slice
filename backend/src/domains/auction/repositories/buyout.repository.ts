import type { BuyoutAuction } from "../entities/buyout-auction";
import type { BuyoutVote } from "../entities/buyout-vote";
import type { BuyoutStatus } from "../../../shared/types";
import type { PaginationParams } from "../../../shared/pagination";

export interface IBuyoutRepository {
  getBuyout(assetId: string, buyoutId: string): Promise<BuyoutAuction | null>;
  findAll(filter?: { status?: BuyoutStatus; assetId?: string }, pagination?: PaginationParams): Promise<{ buyouts: BuyoutAuction[]; total: number }>;
  getVote(assetId: string, buyoutId: string, voter: string): Promise<BuyoutVote | null>;
  proposeBuyout(assetId: string, buyoutId: string, offerPerToken: number, voteDeadline: Date, quorumBps: number, paymentMint: string): Promise<BuyoutAuction>;
  voteBuyout(assetId: string, buyoutId: string, voter: string, approve: boolean): Promise<void>;
  finalizeBuyout(assetId: string, buyoutId: string): Promise<void>;
  listVotes(assetId: string, buyoutId: string): Promise<BuyoutVote[]>;
}

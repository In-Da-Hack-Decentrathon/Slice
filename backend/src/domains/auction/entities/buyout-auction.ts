import type { BuyoutStatus } from "../../../shared/types";

export interface BuyoutAuction {
  assetId: string;
  buyoutId: string;
  proposer: string;
  offerPerToken: number;
  voteDeadline: Date;
  quorumBps: number;
  acceptWeighted: number;
  rejectWeighted: number;
  status: BuyoutStatus;
}

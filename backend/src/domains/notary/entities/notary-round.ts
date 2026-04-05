import type { NotaryRoundType } from "../../../shared/types";

export interface NotaryRound {
  assetId: string;
  roundType: NotaryRoundType;
  status: string; // "active" | "finalized" | "failed"
  requiredVotes: number;
  quorumBps: number;
  deadline: Date;
  totalWeight: number;
  acceptWeight: number;
}

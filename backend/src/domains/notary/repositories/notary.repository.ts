import type { NotaryRound } from "../entities/notary-round";
import type { NotaryVote } from "../entities/notary-vote";
import type { FeeConfig } from "../entities/fee-config";
import type { NotaryRoundType } from "../../../shared/types";
import type { PaginationParams } from "../../../shared/pagination";

export interface INotaryRepository {
  getFeeConfig(): Promise<FeeConfig | null>;
  findAllRounds(filter?: { status?: string }, pagination?: PaginationParams): Promise<{ rounds: NotaryRound[]; total: number }>;
  startRound(assetId: string, roundType: NotaryRoundType, requiredVotes: number, quorumBps: number, deadline: Date): Promise<void>;
  castVote(assetId: string, roundType: NotaryRoundType, notary: string, isValid: boolean, documentHash: string): Promise<void>;
  finalizeRound(assetId: string, roundType: NotaryRoundType): Promise<void>;
  getRound(assetId: string, roundType: NotaryRoundType): Promise<NotaryRound | null>;
  getVote(assetId: string, roundType: NotaryRoundType, notary: string): Promise<NotaryVote | null>;
}

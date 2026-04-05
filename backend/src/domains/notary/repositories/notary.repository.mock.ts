import type { INotaryRepository } from "./notary.repository";
import type { NotaryRound } from "../entities/notary-round";
import type { NotaryVote } from "../entities/notary-vote";
import type { FeeConfig } from "../entities/fee-config";
import type { NotaryRoundType } from "../../../shared/types";
import { type PaginationParams, sortByDate, paginate } from "../../../shared/pagination";

export class InMemoryNotaryRepository implements INotaryRepository {
  private rounds = new Map<string, NotaryRound>();
  private votes = new Map<string, NotaryVote>();
  private feeConfig: FeeConfig | null = null;

  private roundKey(assetId: string, roundType: NotaryRoundType): string {
    return `${assetId}:${roundType}`;
  }

  private voteKey(assetId: string, roundType: NotaryRoundType, notary: string): string {
    return `${assetId}:${roundType}:${notary}`;
  }

  setFeeConfig(cfg: FeeConfig): void {
    this.feeConfig = cfg;
  }

  async getFeeConfig(): Promise<FeeConfig | null> {
    return this.feeConfig;
  }

  async findAllRounds(
    filter?: { status?: string },
    pagination?: PaginationParams,
  ): Promise<{ rounds: NotaryRound[]; total: number }> {
    let rounds = Array.from(this.rounds.values());
    if (filter?.status) {
      rounds = rounds.filter((r) => r.status === filter.status);
    }
    const sorted = sortByDate(rounds, "deadline", pagination?.sortOrder ?? "desc");
    if (!pagination) return { rounds: sorted, total: sorted.length };
    const result = paginate(sorted, pagination);
    return { rounds: result.items, total: result.total };
  }

  async startRound(
    assetId: string,
    roundType: NotaryRoundType,
    requiredVotes: number,
    quorumBps: number,
    deadline: Date,
  ): Promise<void> {
    const key = this.roundKey(assetId, roundType);
    this.rounds.set(key, {
      assetId,
      roundType,
      status: "active",
      requiredVotes,
      quorumBps,
      deadline,
      totalWeight: 0,
      acceptWeight: 0,
    });
  }

  async castVote(
    assetId: string,
    roundType: NotaryRoundType,
    notary: string,
    isValid: boolean,
    documentHash: string,
  ): Promise<void> {
    const weight = 1;
    const vKey = this.voteKey(assetId, roundType, notary);
    this.votes.set(vKey, {
      assetId,
      roundType,
      notary,
      isValid,
      weight,
      documentHash,
    });

    const rKey = this.roundKey(assetId, roundType);
    const round = this.rounds.get(rKey);
    if (round) {
      round.totalWeight += weight;
      if (isValid) {
        round.acceptWeight += weight;
      }
    }
  }

  async finalizeRound(assetId: string, roundType: NotaryRoundType): Promise<void> {
    const key = this.roundKey(assetId, roundType);
    const round = this.rounds.get(key);
    if (round) {
      round.status = "finalized";
    }
  }

  async getRound(assetId: string, roundType: NotaryRoundType): Promise<NotaryRound | null> {
    return this.rounds.get(this.roundKey(assetId, roundType)) ?? null;
  }

  async getVote(assetId: string, roundType: NotaryRoundType, notary: string): Promise<NotaryVote | null> {
    return this.votes.get(this.voteKey(assetId, roundType, notary)) ?? null;
  }
}

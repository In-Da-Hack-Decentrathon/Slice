import type { IAppraisalRepository } from "./appraisal.repository";
import type { AppraisalRound } from "../entities/appraisal-round";
import type { AppraisalCommit } from "../entities/appraisal-commit";
import type { AppraisalConfig } from "../entities/appraisal-config";
import { AppraisalRoundStatus } from "../../../shared/types";
import { type PaginationParams, sortByDate, paginate } from "../../../shared/pagination";

function computeMedian(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

export class InMemoryAppraisalRepository implements IAppraisalRepository {
  private config: AppraisalConfig | null = null;
  private rounds = new Map<string, AppraisalRound>();
  private commits = new Map<string, AppraisalCommit>();

  private commitKey(assetId: string, appraiser: string): string {
    return `${assetId}:${appraiser}`;
  }

  async getConfig(): Promise<AppraisalConfig | null> {
    return this.config;
  }

  async getRound(assetId: string): Promise<AppraisalRound | null> {
    return this.rounds.get(assetId) ?? null;
  }

  async getCommit(assetId: string, appraiser: string): Promise<AppraisalCommit | null> {
    return this.commits.get(this.commitKey(assetId, appraiser)) ?? null;
  }

  async getCommitsForRound(assetId: string): Promise<AppraisalCommit[]> {
    const result: AppraisalCommit[] = [];
    for (const commit of this.commits.values()) {
      if (commit.assetId === assetId) {
        result.push(commit);
      }
    }
    return result;
  }

  async startRound(assetId: string, requiredAppraisals: number, commitDeadline: Date): Promise<void> {
    const revealDeadline = new Date(commitDeadline.getTime() + 3600_000); // +1h default
    const round: AppraisalRound = {
      assetId,
      status: AppraisalRoundStatus.CommitPhase,
      requiredAppraisals,
      commitDeadline,
      revealDeadline,
    };
    this.rounds.set(assetId, round);
  }

  async commitAppraisal(
    assetId: string,
    appraiser: string,
    commitmentHash: string,
    stakeLamports: number,
  ): Promise<void> {
    const commit: AppraisalCommit = {
      assetId,
      appraiser,
      commitmentHash,
      stakeLamports,
      revealed: false,
    };
    this.commits.set(this.commitKey(assetId, appraiser), commit);
  }

  async revealAppraisal(
    assetId: string,
    appraiser: string,
    price: number,
    minHolders: number,
    _salt: string,
  ): Promise<void> {
    const key = this.commitKey(assetId, appraiser);
    const commit = this.commits.get(key);
    if (!commit) throw new Error(`Commit not found: ${key}`);
    commit.revealed = true;
    commit.revealedPrice = price;
    commit.revealedMinHolders = minHolders;
  }

  async findAllRounds(
    filter?: { status?: AppraisalRoundStatus },
    pagination?: PaginationParams,
  ): Promise<{ rounds: AppraisalRound[]; total: number }> {
    let rounds = Array.from(this.rounds.values());
    if (filter?.status) {
      rounds = rounds.filter((r) => r.status === filter.status);
    }
    const sorted = sortByDate(rounds, "commitDeadline", pagination?.sortOrder ?? "desc");
    if (!pagination) return { rounds: sorted, total: sorted.length };
    const result = paginate(sorted, pagination);
    return { rounds: result.items, total: result.total };
  }

  async finalizeAppraisal(
    assetId: string,
    revealedPrices: number[],
    revealedMinHolders: number[],
  ): Promise<void> {
    const round = this.rounds.get(assetId);
    if (!round) throw new Error(`Round not found: ${assetId}`);
    round.status = AppraisalRoundStatus.Finalized;
    round.medianPrice = computeMedian(revealedPrices);
    round.minFractionHolders = computeMedian(revealedMinHolders);
  }
}

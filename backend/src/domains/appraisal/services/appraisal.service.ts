import type { IAppraisalRepository } from "../repositories/appraisal.repository";
import type { AppraisalRound } from "../entities/appraisal-round";
import type { AppraisalCommit } from "../entities/appraisal-commit";
import type { AppraisalConfig } from "../entities/appraisal-config";
import type { AppraisalRoundStatus } from "../../../shared/types";
import { NotFoundError } from "../../../shared/errors";
import { type PaginationParams, type PaginatedResult, paginate } from "../../../shared/pagination";

export class AppraisalService {
  constructor(private repo: IAppraisalRepository) {}

  async getConfig(): Promise<AppraisalConfig | null> {
    return this.repo.getConfig();
  }

  async startRound(assetId: string, requiredAppraisals: number, commitDeadline: Date): Promise<void> {
    await this.repo.startRound(assetId, requiredAppraisals, commitDeadline);
  }

  async submitCommitment(
    assetId: string,
    appraiser: string,
    commitmentHash: string,
    stakeLamports: number,
  ): Promise<void> {
    await this.repo.commitAppraisal(assetId, appraiser, commitmentHash, stakeLamports);
  }

  async revealAppraisal(
    assetId: string,
    appraiser: string,
    price: number,
    minHolders: number,
    salt: string,
  ): Promise<void> {
    await this.repo.revealAppraisal(assetId, appraiser, price, minHolders, salt);
  }

  async finalizeAppraisal(assetId: string): Promise<void> {
    const commits = await this.repo.getCommitsForRound(assetId);
    const revealed = commits.filter((c) => c.revealed);
    const prices = revealed.map((c) => c.revealedPrice!);
    const minHolders = revealed.map((c) => c.revealedMinHolders!);
    await this.repo.finalizeAppraisal(assetId, prices, minHolders);
  }

  async getRound(assetId: string): Promise<AppraisalRound> {
    const round = await this.repo.getRound(assetId);
    if (!round) throw new NotFoundError("AppraisalRound", assetId);
    return round;
  }

  async getCommit(assetId: string, appraiser: string): Promise<AppraisalCommit> {
    const commit = await this.repo.getCommit(assetId, appraiser);
    if (!commit) throw new NotFoundError("AppraisalCommit", `${assetId}:${appraiser}`);
    return commit;
  }

  async getCommitsForRound(assetId: string): Promise<AppraisalCommit[]> {
    return this.repo.getCommitsForRound(assetId);
  }

  async listRounds(
    filter?: { status?: AppraisalRoundStatus },
    pagination?: PaginationParams,
  ): Promise<PaginatedResult<AppraisalRound>> {
    const { rounds, total } = await this.repo.findAllRounds(filter, pagination);
    return {
      items: rounds,
      total,
      limit: pagination?.limit ?? total,
      offset: pagination?.offset ?? 0,
      hasMore: pagination ? pagination.offset + pagination.limit < total : false,
    };
  }
}

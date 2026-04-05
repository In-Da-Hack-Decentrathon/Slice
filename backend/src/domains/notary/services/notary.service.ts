import type { INotaryRepository } from "../repositories/notary.repository";
import type { ILegalTaskRepository } from "../repositories/legal-task.repository";
import type { NotaryRound } from "../entities/notary-round";
import type { NotaryVote } from "../entities/notary-vote";
import type { LegalTask } from "../entities/legal-task";
import type { FeeConfig } from "../entities/fee-config";
import type { NotaryRoundType, LegalTaskStatus } from "../../../shared/types";
import { NotFoundError } from "../../../shared/errors";
import type { PaginationParams, PaginatedResult } from "../../../shared/pagination";

export class NotaryService {
  constructor(
    private notaryRepo: INotaryRepository,
    private legalTaskRepo: ILegalTaskRepository,
  ) {}

  // Notary voting
  async getFeeConfig(): Promise<FeeConfig | null> {
    return this.notaryRepo.getFeeConfig();
  }

  async startRound(
    assetId: string,
    roundType: NotaryRoundType,
    requiredVotes: number,
    quorumBps: number,
    deadline: Date,
  ): Promise<void> {
    await this.notaryRepo.startRound(assetId, roundType, requiredVotes, quorumBps, deadline);
  }

  async castVote(
    assetId: string,
    roundType: NotaryRoundType,
    notary: string,
    isValid: boolean,
    documentHash: string,
  ): Promise<void> {
    await this.notaryRepo.castVote(assetId, roundType, notary, isValid, documentHash);
  }

  async finalizeRound(assetId: string, roundType: NotaryRoundType): Promise<void> {
    await this.notaryRepo.finalizeRound(assetId, roundType);
  }

  async getRound(assetId: string, roundType: NotaryRoundType): Promise<NotaryRound> {
    const round = await this.notaryRepo.getRound(assetId, roundType);
    if (!round) throw new NotFoundError("NotaryRound", `${assetId}:${roundType}`);
    return round;
  }

  async getVote(assetId: string, roundType: NotaryRoundType, notary: string): Promise<NotaryVote> {
    const vote = await this.notaryRepo.getVote(assetId, roundType, notary);
    if (!vote) throw new NotFoundError("NotaryVote", `${assetId}:${roundType}:${notary}`);
    return vote;
  }

  // Legal tasks
  async createLegalTask(assetId: string): Promise<LegalTask> {
    return this.legalTaskRepo.createTask(assetId);
  }

  async claimLegalTask(assetId: string, lawyer: string): Promise<void> {
    await this.legalTaskRepo.claimTask(assetId, lawyer);
  }

  async uploadLegalDocs(assetId: string, lawyer: string, spvDocumentHash: string): Promise<void> {
    await this.legalTaskRepo.uploadDocuments(assetId, lawyer, spvDocumentHash);
  }

  async slashAndRequeue(assetId: string): Promise<void> {
    await this.legalTaskRepo.slashAndRequeue(assetId);
  }

  async getLegalTask(assetId: string): Promise<LegalTask> {
    const task = await this.legalTaskRepo.getTask(assetId);
    if (!task) throw new NotFoundError("LegalTask", assetId);
    return task;
  }

  async listRounds(
    filter?: { status?: string },
    pagination?: PaginationParams,
  ): Promise<PaginatedResult<NotaryRound>> {
    const { rounds, total } = await this.notaryRepo.findAllRounds(filter, pagination);
    return {
      items: rounds,
      total,
      limit: pagination?.limit ?? total,
      offset: pagination?.offset ?? 0,
      hasMore: pagination ? pagination.offset + pagination.limit < total : false,
    };
  }

  async listLegalTasks(
    filter?: { status?: LegalTaskStatus },
    pagination?: PaginationParams,
  ): Promise<PaginatedResult<LegalTask>> {
    const { tasks, total } = await this.legalTaskRepo.findAll(filter, pagination);
    return {
      items: tasks,
      total,
      limit: pagination?.limit ?? total,
      offset: pagination?.offset ?? 0,
      hasMore: pagination ? pagination.offset + pagination.limit < total : false,
    };
  }
}

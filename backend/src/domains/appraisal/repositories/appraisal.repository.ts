import type { AppraisalRound } from "../entities/appraisal-round";
import type { AppraisalCommit } from "../entities/appraisal-commit";
import type { AppraisalConfig } from "../entities/appraisal-config";
import type { AppraisalRoundStatus } from "../../../shared/types";
import type { PaginationParams } from "../../../shared/pagination";

export interface IAppraisalRepository {
  getConfig(): Promise<AppraisalConfig | null>;
  getRound(assetId: string): Promise<AppraisalRound | null>;
  findAllRounds(filter?: { status?: AppraisalRoundStatus }, pagination?: PaginationParams): Promise<{ rounds: AppraisalRound[]; total: number }>;
  getCommit(assetId: string, appraiser: string): Promise<AppraisalCommit | null>;
  getCommitsForRound(assetId: string): Promise<AppraisalCommit[]>;
  startRound(assetId: string, requiredAppraisals: number, commitDeadline: Date): Promise<void>;
  commitAppraisal(assetId: string, appraiser: string, commitmentHash: string, stakeLamports: number): Promise<void>;
  revealAppraisal(assetId: string, appraiser: string, price: number, minHolders: number, salt: string): Promise<void>;
  finalizeAppraisal(assetId: string, revealedPrices: number[], revealedMinHolders: number[]): Promise<void>;
}

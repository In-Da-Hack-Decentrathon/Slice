import type { LegalTask } from "../entities/legal-task";
import type { LegalTaskStatus } from "../../../shared/types";
import type { PaginationParams } from "../../../shared/pagination";

export interface ILegalTaskRepository {
  createTask(assetId: string): Promise<LegalTask>;
  findAll(filter?: { status?: LegalTaskStatus }, pagination?: PaginationParams): Promise<{ tasks: LegalTask[]; total: number }>;
  claimTask(assetId: string, lawyer: string): Promise<void>;
  uploadDocuments(assetId: string, lawyer: string, spvDocumentHash: string): Promise<void>;
  slashAndRequeue(assetId: string): Promise<void>;
  getTask(assetId: string): Promise<LegalTask | null>;
}

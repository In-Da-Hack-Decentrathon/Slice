import { api } from "@/lib/api/client";
import type { NotaryRound, NotaryRoundType, LegalTask, LegalTaskStatus } from "../entities/notary";
import type { PaginatedResponse, PaginationParams } from "@/shared/types";

export interface NotaryRoundsRepository {
  // --- Voting Rounds ---

  /** List notary rounds (paginated) */
  listRounds(params?: PaginationParams & { status?: string }): Promise<PaginatedResponse<NotaryRound>>;

  /** List legal tasks (paginated) */
  listLegalTasks(params?: PaginationParams & { status?: LegalTaskStatus }): Promise<PaginatedResponse<LegalTask>>;

  /** Start a notary round (Oracle) */
  startRound(input: {
    assetId: string;
    roundType: NotaryRoundType;
    requiredVotes: number;
    quorumBps: number;
    deadline: string;
  }): Promise<{ ok: true }>;

  /** Cast a vote in a round (Notary) */
  castVote(assetId: string, input: {
    roundType: NotaryRoundType;
    notary: string;
    isValid: boolean;
    documentHash: string;
  }): Promise<{ ok: true }>;

  /** Finalize round (Oracle) */
  finalizeRound(assetId: string, roundType: NotaryRoundType): Promise<{ ok: true }>;

  /** Get round status */
  getRound(assetId: string, roundType: NotaryRoundType): Promise<NotaryRound>;

  // --- Legal Tasks ---

  /** Create legal task (Oracle) */
  createLegalTask(input: { assetId: string }): Promise<LegalTask>;

  /** Claim a legal task (Lawyer) */
  claimLegalTask(assetId: string, input: { lawyer: string }): Promise<LegalTask>;

  /** Upload SPV documents (Lawyer) */
  uploadSpvDocs(assetId: string, input: {
    lawyer: string;
    spvDocumentHash: string;
  }): Promise<LegalTask>;

  /** Slash expired task and requeue */
  slashLegalTask(assetId: string): Promise<LegalTask>;

  /** Get legal task details */
  getLegalTask(assetId: string): Promise<LegalTask>;
}

export const notaryRoundsRepository: NotaryRoundsRepository = {
  async listRounds(params) {
    return api.getPaginated("/api/v1/notary/rounds", params);
  },
  async listLegalTasks(params) {
    return api.getPaginated("/api/v1/notary/legal-tasks", params);
  },
  async startRound(input) {
    return api.post("/api/v1/notary/rounds", input);
  },
  async castVote(assetId, input) {
    return api.post(`/api/v1/notary/rounds/${encodeURIComponent(assetId)}/vote`, input);
  },
  async finalizeRound(assetId, roundType) {
    return api.post(`/api/v1/notary/rounds/${encodeURIComponent(assetId)}/finalize`, { roundType });
  },
  async getRound(assetId, roundType) {
    return api.get(`/api/v1/notary/rounds/${encodeURIComponent(assetId)}/${roundType}`);
  },
  async createLegalTask(input) {
    return api.post("/api/v1/notary/legal-tasks", input);
  },
  async claimLegalTask(assetId, input) {
    return api.post(`/api/v1/notary/legal-tasks/${encodeURIComponent(assetId)}/claim`, input);
  },
  async uploadSpvDocs(assetId, input) {
    return api.post(`/api/v1/notary/legal-tasks/${encodeURIComponent(assetId)}/upload`, input);
  },
  async slashLegalTask(assetId) {
    return api.post(`/api/v1/notary/legal-tasks/${encodeURIComponent(assetId)}/slash`);
  },
  async getLegalTask(assetId) {
    return api.get(`/api/v1/notary/legal-tasks/${encodeURIComponent(assetId)}`);
  },
};

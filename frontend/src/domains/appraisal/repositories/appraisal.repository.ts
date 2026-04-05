import { api } from "@/lib/api/client";
import type { AppraisalRound, AppraisalRoundStatus, AppraisalCommit } from "../entities/appraisal";
import type { PaginatedResponse, PaginationParams } from "@/shared/types";

export interface AppraisalRepository {
  /** List appraisal rounds (paginated) */
  listRounds(params?: PaginationParams & { status?: AppraisalRoundStatus }): Promise<PaginatedResponse<AppraisalRound>>;

  /** Start a new appraisal round (Oracle) */
  startRound(input: {
    assetId: string;
    requiredAppraisals: number;
    commitDeadline: string;
  }): Promise<{ ok: true }>;

  /** Submit a blind commitment (Appraiser) */
  commit(input: {
    assetId: string;
    appraiser: string;
    commitmentHash: string;
    stakeLamports: number;
  }): Promise<AppraisalCommit>;

  /** Reveal the appraised value (Appraiser) */
  reveal(input: {
    assetId: string;
    appraiser: string;
    price: number;
    minHolders: number;
    salt: string;
  }): Promise<AppraisalCommit>;

  /** Finalize the round — compute median (Oracle) */
  finalize(assetId: string): Promise<{ ok: true }>;

  /** Get current round status */
  getRound(assetId: string): Promise<AppraisalRound>;

  /** List all commits for a round */
  getCommits(assetId: string): Promise<AppraisalCommit[]>;
}

export const appraisalRepository: AppraisalRepository = {
  async listRounds(params) {
    return api.getPaginated("/api/v1/appraisals/rounds", params);
  },
  async startRound(input) {
    return api.post("/api/v1/appraisals/rounds", input);
  },
  async commit(input) {
    return api.post("/api/v1/appraisals/commit", input);
  },
  async reveal(input) {
    return api.post("/api/v1/appraisals/reveal", input);
  },
  async finalize(assetId) {
    return api.post(`/api/v1/appraisals/${encodeURIComponent(assetId)}/finalize`);
  },
  async getRound(assetId) {
    return api.get(`/api/v1/appraisals/${encodeURIComponent(assetId)}/round`);
  },
  async getCommits(assetId) {
    return api.get(`/api/v1/appraisals/${encodeURIComponent(assetId)}/commits`);
  },
};

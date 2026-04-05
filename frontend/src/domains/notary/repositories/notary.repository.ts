import { api } from "@/lib/api/client";
import { kratosApi } from "@/lib/api/kratos-client";
import type { Ballot, BallotVote, Notary, NotaryDashboard, VoteChoice } from "../entities/notary";

export interface NotaryRepository {
  listBallots(filter?: "active" | "closed" | "all"): Promise<Ballot[]>;
  getBallot(ballotId: string): Promise<Ballot>;
  castVote(ballotId: string, choice: VoteChoice): Promise<BallotVote>;
  getRoster(): Promise<Notary[]>;
  getDashboard(): Promise<NotaryDashboard>;
}

export const notaryRepository: NotaryRepository = {
  async listBallots(filter) {
    const query = filter ? `?filter=${filter}` : "";
    const url = `/api/notary/ballots${query}`;
    console.log("[notary] listBallots →", url);
    const res = await kratosApi.get<{ ballots: Ballot[] } | Ballot[]>(url);
    console.log("[notary] listBallots ←", res);
    return Array.isArray(res) ? res : res.ballots ?? [];
  },

  async getBallot(ballotId) {
    return kratosApi.get(`/api/notary/ballots/${encodeURIComponent(ballotId)}`);
  },

  async castVote(ballotId, choice) {
    return kratosApi.post(`/api/notary/ballots/${encodeURIComponent(ballotId)}/vote`, { choice });
  },

  async getRoster() {
    return kratosApi.get("/api/notary/notaries/roster");
  },

  async getDashboard() {
    const url = "/api/v1/notary/dashboard";
    console.log("[notary] getDashboard →", url);
    const res = await api.get<NotaryDashboard>(url);
    console.log("[notary] getDashboard ←", res);
    return res;
  },
};

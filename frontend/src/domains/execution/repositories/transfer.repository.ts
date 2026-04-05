import { api } from "@/lib/api/client";
import type { Agreement, AgreementVote, ForcedTransferReason } from "@/domains/agreement/entities/agreement";

export interface InitiateTransferInput {
  agreementId: string;
  assetId: string;
  proposedRecipient: string;
  reason: ForcedTransferReason;
  minVoters: number;
  votingDurationDays: number;
}

export interface ActiveTransfer {
  agreementId: string;
  assetId: string;
  assetOwner: string;
  proposedRecipient: string;
  reason: ForcedTransferReason;
  votingEnd: string;
  minVoters: number;
  approvalCount: number;
  rejectionCount: number;
}

export interface TransferRepository {
  initiate(data: InitiateTransferInput): Promise<Agreement>;
  listActive(): Promise<ActiveTransfer[]>;
  getPendingFor(verifierWallet: string): Promise<ActiveTransfer[]>;
  vote(agreementId: string, voterWallet: string, approve: boolean): Promise<AgreementVote>;
  veto(agreementId: string, ownerWallet: string): Promise<Agreement>;
  resolve(agreementId: string): Promise<Agreement>;
  listVotes(agreementId: string): Promise<AgreementVote[]>;
}

export const transferRepository: TransferRepository = {
  async initiate(data) {
    return api.post("/api/v1/transfers/initiate", data);
  },
  async listActive() {
    return api.get("/api/v1/transfers/active");
  },
  async getPendingFor(verifierWallet) {
    return api.get(`/api/v1/transfers/pending-for/${encodeURIComponent(verifierWallet)}`);
  },
  async vote(agreementId, voterWallet, approve) {
    return api.post(`/api/v1/transfers/${agreementId}/vote`, { voterWallet, approve });
  },
  async veto(agreementId, ownerWallet) {
    return api.post(`/api/v1/transfers/${agreementId}/veto`, { ownerWallet });
  },
  async resolve(agreementId) {
    return api.post(`/api/v1/transfers/${agreementId}/resolve`);
  },
  async listVotes(agreementId) {
    return api.get(`/api/v1/transfers/${agreementId}/votes`);
  },
};

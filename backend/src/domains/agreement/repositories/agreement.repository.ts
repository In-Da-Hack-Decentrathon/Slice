import type { Agreement } from "../entities/agreement";
import type { AgreementStatus, AgreementType } from "../../../shared/types";
import type { PaginationParams } from "../../../shared/pagination";

export interface AgreementListFilter {
  partyWallet?: string;
  status?: AgreementStatus;
  type?: AgreementType;
  assetId?: string;
}

export interface IAgreementRepository {
  save(agreement: Agreement): Promise<void>;
  findById(agreementId: string): Promise<Agreement | null>;
  findByParty(wallet: string): Promise<Agreement[]>;
  findByStatus(status: AgreementStatus): Promise<Agreement[]>;
  findByParent(parentAgreementId: string): Promise<Agreement[]>;
  findAll(filter?: AgreementListFilter, pagination?: PaginationParams): Promise<{ agreements: Agreement[]; total: number }>;
  updateStatus(agreementId: string, status: AgreementStatus): Promise<void>;
  updatePartyB(agreementId: string, partyB: string): Promise<void>;
  updateVotingCounts(agreementId: string, approvalCount: number, rejectionCount: number): Promise<void>;
  updateVotingEnd(agreementId: string, votingEnd: Date): Promise<void>;
  markTerminated(agreementId: string): Promise<void>;
}

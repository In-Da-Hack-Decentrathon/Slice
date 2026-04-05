import type { IAgreementRepository, AgreementListFilter } from "./agreement.repository";
import type { Agreement } from "../entities/agreement";
import type { AgreementStatus } from "../../../shared/types";
import type { PaginationParams } from "../../../shared/pagination";
import { sortByDate } from "../../../shared/pagination";

export class InMemoryAgreementRepository implements IAgreementRepository {
  private agreements = new Map<string, Agreement>();

  async save(agreement: Agreement): Promise<void> {
    this.agreements.set(agreement.agreementId, { ...agreement });
  }

  async findById(agreementId: string): Promise<Agreement | null> {
    return this.agreements.get(agreementId) ?? null;
  }

  async findByParty(wallet: string): Promise<Agreement[]> {
    const { agreements } = await this.findAll({ partyWallet: wallet });
    return agreements;
  }

  async findByStatus(status: AgreementStatus): Promise<Agreement[]> {
    const { agreements } = await this.findAll({ status });
    return agreements;
  }

  async findByParent(parentAgreementId: string): Promise<Agreement[]> {
    return [...this.agreements.values()].filter(
      (a) => a.parentAgreementId === parentAgreementId,
    );
  }

  async findAll(filter?: AgreementListFilter, pagination?: PaginationParams): Promise<{ agreements: Agreement[]; total: number }> {
    let list = [...this.agreements.values()];
    if (filter?.partyWallet) {
      list = list.filter((a) => a.partyA === filter.partyWallet || a.partyB === filter.partyWallet);
    }
    if (filter?.status) {
      list = list.filter((a) => a.status === filter.status);
    }
    if (filter?.type) {
      list = list.filter((a) => a.agreementType === filter.type);
    }
    if (filter?.assetId) {
      list = list.filter((a) => a.assetA === filter.assetId || a.assetB === filter.assetId);
    }
    const sorted = sortByDate(list, "createdAt", pagination?.sortOrder ?? "desc");
    if (!pagination) {
      return { agreements: sorted, total: sorted.length };
    }
    const total = sorted.length;
    const items = sorted.slice(pagination.offset, pagination.offset + pagination.limit);
    return { agreements: items, total };
  }

  async updateStatus(agreementId: string, status: AgreementStatus): Promise<void> {
    const agreement = this.agreements.get(agreementId);
    if (agreement) {
      agreement.status = status;
      agreement.updatedAt = new Date();
    }
  }

  async updatePartyB(agreementId: string, partyB: string): Promise<void> {
    const agreement = this.agreements.get(agreementId);
    if (agreement) {
      agreement.partyB = partyB;
      agreement.updatedAt = new Date();
    }
  }

  async updateVotingCounts(agreementId: string, approvalCount: number, rejectionCount: number): Promise<void> {
    const agreement = this.agreements.get(agreementId);
    if (agreement) {
      agreement.approvalCount = approvalCount;
      agreement.rejectionCount = rejectionCount;
      agreement.updatedAt = new Date();
    }
  }

  async updateVotingEnd(agreementId: string, votingEnd: Date): Promise<void> {
    const agreement = this.agreements.get(agreementId);
    if (agreement) {
      agreement.votingEnd = votingEnd;
      agreement.updatedAt = new Date();
    }
  }

  async markTerminated(agreementId: string): Promise<void> {
    const agreement = this.agreements.get(agreementId);
    if (agreement) {
      agreement.isTerminated = true;
      agreement.updatedAt = new Date();
    }
  }
}

import type { IAgreementVoteRepository } from "./agreement-vote.repository";
import type { AgreementVote } from "../entities/agreement-vote";

export class InMemoryAgreementVoteRepository implements IAgreementVoteRepository {
  private votes = new Map<string, AgreementVote>();

  private key(agreementId: string, voter: string): string {
    return `${agreementId}:${voter}`;
  }

  async save(vote: AgreementVote): Promise<void> {
    this.votes.set(this.key(vote.agreementId, vote.voter), { ...vote });
  }

  async findByAgreement(agreementId: string): Promise<AgreementVote[]> {
    return [...this.votes.values()].filter((v) => v.agreementId === agreementId);
  }

  async findByVoter(agreementId: string, voter: string): Promise<AgreementVote | null> {
    return this.votes.get(this.key(agreementId, voter)) ?? null;
  }

  async countApprovals(agreementId: string): Promise<number> {
    return (await this.findByAgreement(agreementId)).filter((v) => v.approve).length;
  }

  async countRejections(agreementId: string): Promise<number> {
    return (await this.findByAgreement(agreementId)).filter((v) => !v.approve).length;
  }

  async countTotal(agreementId: string): Promise<number> {
    return (await this.findByAgreement(agreementId)).length;
  }
}

import type { AgreementVote } from "../entities/agreement-vote";

export interface IAgreementVoteRepository {
  save(vote: AgreementVote): Promise<void>;
  findByAgreement(agreementId: string): Promise<AgreementVote[]>;
  findByVoter(agreementId: string, voter: string): Promise<AgreementVote | null>;
  countApprovals(agreementId: string): Promise<number>;
  countRejections(agreementId: string): Promise<number>;
  countTotal(agreementId: string): Promise<number>;
}

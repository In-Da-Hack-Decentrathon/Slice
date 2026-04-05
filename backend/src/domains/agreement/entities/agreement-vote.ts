export interface AgreementVote {
  agreementId: string;
  voter: string; // verifier wallet
  approve: boolean;
  votedAt: Date;
}

import type { AgreementStatus, AgreementType, AddendumType, ForcedTransferReason } from "../../../shared/types";

export interface Payment {
  amount: bigint;
  mint: string | null; // null = native SOL, string = SPL token mint address
}

export interface Agreement {
  agreementId: string;
  agreementType: AgreementType;
  partyA: string;
  partyB: string | null;
  assetA: string | null;
  assetB: string | null;
  paymentA: Payment;
  paymentB: Payment;
  expirationTime: Date;
  status: AgreementStatus;

  // Parent-child (addenda)
  parentAgreementId: string | null; // null = root agreement
  addendumType: AddendumType | null; // set for child agreements
  isTerminated: boolean; // true if Termination addendum was executed

  // Forced transfer & voting
  forcedTransferReason: ForcedTransferReason | null;
  proposedRecipient: string | null; // target wallet for forced transfer
  votingEnd: Date | null; // voting deadline
  minVoters: number; // required voters (0 for normal agreements)
  approvalCount: number;
  rejectionCount: number;

  createdAt: Date;
  updatedAt: Date;
}

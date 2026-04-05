export type AgreementType =
  | "direct_transfer"
  | "barter"
  | "temporary_exchange"
  | "sale"
  | "barter_with_surcharge"
  | "gift"
  | "forced_transfer";

export type AgreementStatus =
  | "proposed"
  | "accepted_and_locked"
  | "executed"
  | "expired_reverted"
  | "cancelled"
  | "vetoed"
  | "voting_in_progress";

export type AddendumType = "modification" | "termination";

export type ForcedTransferReason = "incapacitation" | "court_order";

export interface Payment {
  amount: string;
  mint: string | null;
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
  expirationTime: string;
  status: AgreementStatus;
  parentAgreementId: string | null;
  addendumType: AddendumType | null;
  isTerminated: boolean;
  forcedTransferReason: ForcedTransferReason | null;
  proposedRecipient: string | null;
  votingEnd: string | null;
  minVoters: number;
  approvalCount: number;
  rejectionCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface AgreementVote {
  agreementId: string;
  voter: string;
  approve: boolean;
  votedAt: string;
}

export const AGREEMENT_TYPE_LABELS: Record<
  AgreementType,
  { en: string; description: string }
> = {
  direct_transfer: {
    en: "Direct Transfer",
    description: "Transfer asset to another party",
  },
  barter: {
    en: "Barter",
    description: "Exchange asset for another asset",
  },
  temporary_exchange: {
    en: "Temporary Exchange",
    description: "Swap assets with auto-return on expiry",
  },
  sale: {
    en: "Sale",
    description: "Sell asset for SOL or tokens",
  },
  barter_with_surcharge: {
    en: "Barter + Payment",
    description: "Exchange asset plus token payment",
  },
  gift: {
    en: "Gift",
    description: "Transfer asset for free",
  },
  forced_transfer: {
    en: "Forced Transfer",
    description: "Asset transferred by Oracle Council decision",
  },
};

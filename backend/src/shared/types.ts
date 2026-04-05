export enum Role {
  Regular = "regular",
  Verifier = "verifier",
  Appraiser = "appraiser",
  Lawyer = "lawyer",
  Notary = "notary",
  Admin = "admin",
}

export enum KycProvider {
  Sumsub = 0,
  BinanceKyc = 1,
  Civic = 2,
  Mock = 255,
}

export enum AssetStatus {
  PendingVerification = "pending_verification",
  NotaryPreCheck = "notary_pre_check",
  Verified = "verified",
  PendingEvaluation = "pending_evaluation",
  Evaluated = "evaluated",
  Funding = "funding",
  InLegalPool = "in_legal_pool",
  LegalProcessing = "legal_processing",
  LegallyBound = "legally_bound",
  NotaryPostCheck = "notary_post_check",
  Fractionalized = "fractionalized",
  Dissolved = "dissolved",
  Cancelled = "cancelled",
  LockedInContract = "locked_in_contract",
}

/** Metadata lifecycle for MVP asset definitions (Story 3 — visible in UI alongside verification status). */
export enum PublicationStatus {
  Draft = "draft",
  Published = "published",
}

export enum ReviewStatus {
  Pending = "pending",
  Approved = "approved",
  Rejected = "rejected",
  SignedOnChain = "signed_on_chain",
}

export enum AgreementStatus {
  Proposed = "proposed",
  AcceptedAndLocked = "accepted_and_locked",
  Executed = "executed",
  ExpiredReverted = "expired_reverted",
  Cancelled = "cancelled",
  Vetoed = "vetoed",
  VotingInProgress = "voting_in_progress",
}

export enum AddendumType {
  Modification = "modification",
  Termination = "termination",
}

export enum ForcedTransferReason {
  Incapacitation = "incapacitation",
  CourtOrder = "court_order",
}

export enum AgreementType {
  DirectTransfer = "direct_transfer",
  Barter = "barter",
  TemporaryExchange = "temporary_exchange",
  Sale = "sale",
  BarterWithSurcharge = "barter_with_surcharge",
  Gift = "gift",
  ForcedTransfer = "forced_transfer",
}

export enum AppraisalRoundStatus {
  CommitPhase = "commit_phase",
  RevealPhase = "reveal_phase",
  Finalized = "finalized",
  Failed = "failed",
}

export enum VaultStatus {
  Active = "active",
  BuyoutProposed = "buyout_proposed",
  Dissolved = "dissolved",
}

export enum CampaignStatus {
  Open = "open",
  Funded = "funded",
  Failed = "failed",
  Settled = "settled",
  Cancelled = "cancelled",
}

export enum BuyoutStatus {
  Proposed = "proposed",
  Accepted = "accepted",
  Rejected = "rejected",
  Executed = "executed",
  Expired = "expired",
}

export enum NotaryRoundType {
  PreCheck = 0,
  PostCheck = 1,
}

export enum LegalTaskStatus {
  Available = "available",
  Claimed = "claimed",
  Completed = "completed",
  Expired = "expired",
}

export enum SettlementStatus {
  Pending = "pending",
  Settled = "settled",
  Failed = "failed",
}

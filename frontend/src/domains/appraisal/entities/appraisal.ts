export type AppraisalRoundStatus =
  | "commit_phase"
  | "reveal_phase"
  | "finalized"
  | "failed";

export interface AppraisalRound {
  assetId: string;
  status: AppraisalRoundStatus;
  requiredAppraisals: number;
  commitDeadline: string;
  revealDeadline: string;
  medianPrice?: number;
  minFractionHolders?: number;
}

export interface AppraisalCommit {
  assetId: string;
  appraiser: string;
  commitmentHash: string;
  stakeLamports: number;
  revealed: boolean;
  revealedPrice?: number;
  revealedMinHolders?: number;
}

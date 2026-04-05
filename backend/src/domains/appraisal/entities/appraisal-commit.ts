export interface AppraisalCommit {
  assetId: string;
  appraiser: string;
  commitmentHash: string;
  stakeLamports: number;
  revealed: boolean;
  revealedPrice?: number;
  revealedMinHolders?: number;
}

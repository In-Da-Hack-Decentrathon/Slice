import type { AppraisalRoundStatus } from "../../../shared/types";

export interface AppraisalRound {
  assetId: string;
  status: AppraisalRoundStatus;
  requiredAppraisals: number;
  commitDeadline: Date;
  revealDeadline: Date;
  medianPrice?: number;
  minFractionHolders?: number;
}

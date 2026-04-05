import type { NotaryRoundType } from "../../../shared/types";

export interface NotaryVote {
  assetId: string;
  roundType: NotaryRoundType;
  notary: string;
  isValid: boolean;
  weight: number;
  documentHash: string;
}

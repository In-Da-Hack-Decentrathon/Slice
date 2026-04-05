import type { LegalTaskStatus } from "../../../shared/types";

export interface LegalTask {
  assetId: string;
  status: LegalTaskStatus;
  lawyer: string | null;
  claimedAt: Date | null;
  deadline: Date | null;
  spvDocumentHash: string | null;
}

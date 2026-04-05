export type NodeType =
  | "user"
  | "asset"
  | "agreement"
  | "vote"
  | "vault"
  | "campaign"
  | "buyout"
  | "market"
  | "notary_round"
  | "legal_task"
  | "appraisal"
  | "kyc"
  | "reputation"
  | "verification"
  | "settlement_batch"
  | "buyout_vote"
  | "investor_deposit"
  | "appraisal_commit";

export type SearchType = "user" | "asset" | "agreement" | "market" | "unknown";

export interface ExplorerNode {
  type: NodeType;
  id: string;
  data: Record<string, unknown>;
  related: ExplorerNode[];
}

export interface ExplorerResponse {
  data: ExplorerNode | null;
  searchType: SearchType;
}

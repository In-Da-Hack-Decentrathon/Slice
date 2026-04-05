export type VoteChoice = "for" | "against" | "abstain";

export interface Ballot {
  id: string;
  title: string;
  description: string;
  state: "active" | "closed";
  opensAt: string;
  closesAt: string;
  closedAt: string | null;
  totalVotes: number;
  forCount?: number;
  againstCount?: number;
  abstainCount?: number;
}

export interface BallotVote {
  ballotId: string;
  voter: string;
  choice: VoteChoice;
  votedAt: string;
}

export interface Notary {
  identityId: string;
  displayName: string;
  isActive: boolean;
}

export interface NotaryDashboard {
  rounds: { total: number; active: number; finalized: number };
  legalTasks: { total: number; available: number; claimed: number; completed: number };
  recentRounds: NotaryRound[];
  recentTasks: LegalTask[];
}

// --- On-chain Notary Rounds ---

/** 0 = PreCheck (physical asset), 1 = PostCheck (SPV legal docs) */
export type NotaryRoundType = 0 | 1;

export interface NotaryRound {
  assetId: string;
  roundType: NotaryRoundType;
  status: string;
  requiredVotes: number;
  quorumBps: number;
  deadline: string;
  totalWeight: number;
  acceptWeight: number;
}

export type LegalTaskStatus =
  | "available"
  | "claimed"
  | "completed"
  | "expired";

export interface LegalTask {
  assetId: string;
  status: LegalTaskStatus;
  lawyer: string | null;
  claimedAt: string | null;
  deadline: string | null;
  spvDocumentHash: string | null;
}

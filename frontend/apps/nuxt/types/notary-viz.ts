/**
 * Single visualization DTO for notary graph + table (STA-94 / STA-96).
 * Aggregate totals only; other notaries’ vote directions are never exposed.
 */
export interface BallotTotalsSlice {
  optionId: string;
  label: string;
  count: number;
}

export interface NotaryParticipationRow {
  notaryId: string;
  displayName: string;
  /** Whether this notary submitted a ballot (direction not implied for others). */
  hasVoted: boolean;
  /** Row is the authenticated notary. */
  isViewer: boolean;
  /** Only when isViewer && hasVoted — this notary’s chosen option label. */
  viewerOptionLabel?: string;
}

export interface BallotVisualizationDto {
  ballotId: string;
  title: string;
  status: "open" | "closed";
  deadline: string;
  totals: BallotTotalsSlice[];
  /** Viewer’s own vote if any; null if not cast. */
  selfVote: { optionId: string } | null;
  notaryParticipation: NotaryParticipationRow[];
}

export interface BallotListItemDto {
  id: string;
  title: string;
  status: "open" | "closed";
  deadline: string;
  /** Whether the authenticated notary has voted on this ballot. */
  viewerHasVoted: boolean;
  /** Participation summary for hub (counts only). */
  participation: { votedCount: number; eligibleCount: number };
}

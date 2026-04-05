import type {
  BallotListItemDto,
  BallotVisualizationDto,
} from "../../types/notary-viz";

/** Stored list fields before viewer-specific enrichment. */
interface BallotListCore {
  id: string;
  title: string;
  status: "open" | "closed";
  deadline: string;
}

/** Internal-only: how each notary voted (never sent to client for other rows). */
interface InternalBallot {
  list: BallotListCore;
  votes: Record<string, string | null>; // notaryId -> optionId | null
  options: { id: string; label: string }[];
}

const OPTIONS_AB = [
  { id: "opt-yes", label: "Approve" },
  { id: "opt-no", label: "Reject" },
  { id: "opt-abs", label: "Abstain" },
];

let INTERNAL: Record<string, InternalBallot> = {
  "ballot-alpha": {
    list: {
      id: "ballot-alpha",
      title: "Release cadence — Q2",
      status: "open",
      deadline: "2026-04-15T23:59:59.000Z",
    },
    options: OPTIONS_AB,
    votes: {
      n1: "opt-yes",
      n2: "opt-yes",
      n3: null,
      n4: "opt-abs",
    },
  },
  "ballot-beta": {
    list: {
      id: "ballot-beta",
      title: "Treasury adjustment proposal",
      status: "closed",
      deadline: "2026-03-01T12:00:00.000Z",
    },
    options: OPTIONS_AB,
    votes: {
      n1: "opt-no",
      n2: "opt-yes",
      n3: "opt-yes",
      n4: "opt-yes",
    },
  },
};

const NOTARY_META: { id: string; displayName: string }[] = [
  { id: "n1", displayName: "Notary Chen" },
  { id: "n2", displayName: "Notary Okonkwo" },
  { id: "n3", displayName: "Notary Patel" },
  { id: "n4", displayName: "Notary Silva" },
];

const ELIGIBLE_COUNT = NOTARY_META.length;

function participationCounts(b: InternalBallot): { votedCount: number; eligibleCount: number } {
  let votedCount = 0;
  for (const nid of Object.keys(b.votes)) {
    if (b.votes[nid] != null) votedCount += 1;
  }
  return { votedCount, eligibleCount: ELIGIBLE_COUNT };
}

function listItemForViewer(b: InternalBallot, viewerNotaryId: string | null): BallotListItemDto {
  const { votedCount, eligibleCount } = participationCounts(b);
  const viewerHasVoted =
    viewerNotaryId != null && b.votes[viewerNotaryId] != null;
  return {
    ...b.list,
    viewerHasVoted,
    participation: { votedCount, eligibleCount },
  };
}

export function listBallots(): BallotListItemDto[] {
  return Object.values(INTERNAL).map((b) => listItemForViewer(b, null));
}

export function listBallotsForViewer(
  viewerNotaryId: string | null,
): BallotListItemDto[] {
  return Object.values(INTERNAL).map((b) => listItemForViewer(b, viewerNotaryId));
}

export type CastVoteResult =
  | { ok: true }
  | { error: "not_found" | "closed" | "already_voted" | "invalid_choice" };

/** Mutates in-memory demo store. Production replaces with DB. */
export function castVote(
  ballotId: string,
  notaryId: string,
  choice: string,
): CastVoteResult {
  const b = INTERNAL[ballotId];
  if (!b) return { error: "not_found" };
  if (b.list.status === "closed") return { error: "closed" };
  const valid = b.options.some((o) => o.id === choice);
  if (!valid) return { error: "invalid_choice" };
  if (b.votes[notaryId] != null) return { error: "already_voted" };
  b.votes[notaryId] = choice;
  return { ok: true };
}

export function getVisualization(
  ballotId: string,
  viewerNotaryId: string | null,
): BallotVisualizationDto | null {
  const b = INTERNAL[ballotId];
  if (!b) return null;

  const counts = new Map<string, number>();
  for (const o of b.options) counts.set(o.id, 0);
  for (const nid of Object.keys(b.votes)) {
    const vid = b.votes[nid];
    if (vid) counts.set(vid, (counts.get(vid) ?? 0) + 1);
  }

  const totals = b.options.map((o) => ({
    optionId: o.id,
    label: o.label,
    count: counts.get(o.id) ?? 0,
  }));

  let selfVote: { optionId: string } | null = null;
  if (viewerNotaryId) {
    const v = b.votes[viewerNotaryId];
    if (v) selfVote = { optionId: v };
  }

  const notaryParticipation = NOTARY_META.map((m) => {
    const voted = b.votes[m.id] != null;
    const isViewer = viewerNotaryId === m.id;
    const opt = b.votes[m.id]
      ? b.options.find((o) => o.id === b.votes[m.id])
      : undefined;
    const row: BallotVisualizationDto["notaryParticipation"][number] = {
      notaryId: m.id,
      displayName: m.displayName,
      hasVoted: voted,
      isViewer,
    };
    if (isViewer && voted && opt) {
      row.viewerOptionLabel = opt.label;
    }
    return row;
  });

  notaryParticipation.sort((a, b) => {
    if (a.isViewer !== b.isViewer) return a.isViewer ? -1 : 1;
    if (a.hasVoted !== b.hasVoted) return a.hasVoted ? -1 : 1;
    return a.displayName.localeCompare(b.displayName);
  });

  return {
    ballotId: b.list.id,
    title: b.list.title,
    status: b.list.status,
    deadline: b.list.deadline,
    totals,
    selfVote,
    notaryParticipation,
  };
}

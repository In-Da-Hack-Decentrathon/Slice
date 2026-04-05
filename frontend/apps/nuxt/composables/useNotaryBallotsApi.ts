import type { BallotListItemDto, BallotVisualizationDto } from "~/types/notary-viz";

const fetchOpts = { credentials: "include" as const };

export function useNotaryBallotsApi() {
  async function listBallots(
    filter?: "open" | "closed",
  ): Promise<BallotListItemDto[]> {
    const q =
      filter === "open" || filter === "closed"
        ? `?filter=${encodeURIComponent(filter)}`
        : "";
    const res = await $fetch<{ ballots: BallotListItemDto[] }>(
      `/api/notary/ballots${q}`,
      fetchOpts,
    );
    return res.ballots;
  }

  async function getVisualization(
    ballotId: string,
  ): Promise<BallotVisualizationDto> {
    const res = await $fetch<{
      ok: true;
      visualization: BallotVisualizationDto;
    }>(
      `/api/notary/ballots/${encodeURIComponent(ballotId)}/visualization`,
      fetchOpts,
    );
    return res.visualization;
  }

  async function castVote(
    ballotId: string,
    choice: string,
  ): Promise<BallotVisualizationDto> {
    const res = await $fetch<{
      ok: true;
      visualization: BallotVisualizationDto;
    }>(`/api/notary/ballots/${encodeURIComponent(ballotId)}/votes`, {
      ...fetchOpts,
      method: "POST",
      body: { choice },
    });
    return res.visualization;
  }

  return { listBallots, getVisualization, castVote };
}

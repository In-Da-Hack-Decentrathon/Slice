import { Elysia, t } from "elysia";
import type { NotaryService } from "../services/notary.service";
import { domainErrorHandler } from "../../../shared/domain-error-handler";
import { NotaryRoundType, type LegalTaskStatus } from "../../../shared/types";
import { parsePagination, PaginationQuery, paginatedResponse } from "../../../shared/pagination";

export function notaryComplianceRoutes(service: NotaryService) {
  return new Elysia({ prefix: "/api/v1/notary" })
    .use(domainErrorHandler)

    // --- Notary rounds ---

    .get(
      "/rounds",
      async ({ query }) => {
        const pagination = parsePagination(query);
        const filter = query.status ? { status: query.status } : undefined;
        const result = await service.listRounds(filter, pagination);
        return paginatedResponse(result);
      },
      {
        query: t.Object({
          ...PaginationQuery,
          status: t.Optional(t.String()),
        }),
        detail: { summary: "List notary rounds", tags: ["Notary"] },
      },
    )
    .post(
      "/rounds",
      async ({ body }) => {
        await service.startRound(
          body.assetId,
          body.roundType as NotaryRoundType,
          body.requiredVotes,
          body.quorumBps,
          new Date(body.deadline),
        );
        return { data: { ok: true } };
      },
      {
        body: t.Object({
          assetId: t.String(),
          roundType: t.Union([t.Literal(0), t.Literal(1)]),
          requiredVotes: t.Number(),
          quorumBps: t.Number(),
          deadline: t.String(),
        }),
        detail: { summary: "Start a notary voting round", tags: ["Notary"] },
      },
    )
    .post(
      "/rounds/:assetId/vote",
      async ({ params, body }) => {
        await service.castVote(
          params.assetId,
          body.roundType as NotaryRoundType,
          body.notary,
          body.isValid,
          body.documentHash,
        );
        return { data: { ok: true } };
      },
      {
        params: t.Object({ assetId: t.String() }),
        body: t.Object({
          roundType: t.Union([t.Literal(0), t.Literal(1)]),
          notary: t.String(),
          isValid: t.Boolean(),
          documentHash: t.String(),
        }),
        detail: { summary: "Cast a notary vote", tags: ["Notary"] },
      },
    )
    .post(
      "/rounds/:assetId/finalize",
      async ({ params, body }) => {
        await service.finalizeRound(params.assetId, body.roundType as NotaryRoundType);
        return { data: { ok: true } };
      },
      {
        params: t.Object({ assetId: t.String() }),
        body: t.Object({
          roundType: t.Union([t.Literal(0), t.Literal(1)]),
        }),
        detail: { summary: "Finalize a notary round", tags: ["Notary"] },
      },
    )
    .get(
      "/rounds/:assetId/:roundType",
      async ({ params }) => {
        const round = await service.getRound(params.assetId, Number(params.roundType) as NotaryRoundType);
        return { data: round };
      },
      {
        params: t.Object({ assetId: t.String(), roundType: t.Union([t.Literal("0"), t.Literal("1")]) }),
        detail: { summary: "Get notary round details", tags: ["Notary"] },
      },
    )

    // --- Legal tasks ---

    .get(
      "/legal-tasks",
      async ({ query }) => {
        const pagination = parsePagination(query);
        const filter = query.status ? { status: query.status as LegalTaskStatus } : undefined;
        const result = await service.listLegalTasks(filter, pagination);
        return paginatedResponse(result);
      },
      {
        query: t.Object({
          ...PaginationQuery,
          status: t.Optional(t.String()),
        }),
        detail: { summary: "List legal tasks", tags: ["Notary"] },
      },
    )
    .post(
      "/legal-tasks",
      async ({ body }) => {
        const task = await service.createLegalTask(body.assetId);
        return { data: task };
      },
      {
        body: t.Object({ assetId: t.String() }),
        detail: { summary: "Create a legal task", tags: ["Notary"] },
      },
    )
    .post(
      "/legal-tasks/:assetId/claim",
      async ({ params, body }) => {
        await service.claimLegalTask(params.assetId, body.lawyer);
        return { data: { ok: true } };
      },
      {
        params: t.Object({ assetId: t.String() }),
        body: t.Object({ lawyer: t.String() }),
        detail: { summary: "Claim a legal task", tags: ["Notary"] },
      },
    )
    .post(
      "/legal-tasks/:assetId/upload",
      async ({ params, body }) => {
        await service.uploadLegalDocs(params.assetId, body.lawyer, body.spvDocumentHash);
        return { data: { ok: true } };
      },
      {
        params: t.Object({ assetId: t.String() }),
        body: t.Object({
          lawyer: t.String(),
          spvDocumentHash: t.String(),
        }),
        detail: { summary: "Upload legal documents", tags: ["Notary"] },
      },
    )
    .post(
      "/legal-tasks/:assetId/slash",
      async ({ params }) => {
        await service.slashAndRequeue(params.assetId);
        return { data: { ok: true } };
      },
      {
        params: t.Object({ assetId: t.String() }),
        detail: { summary: "Slash lawyer and requeue task", tags: ["Notary"] },
      },
    )
    .get(
      "/legal-tasks/:assetId",
      async ({ params }) => {
        const task = await service.getLegalTask(params.assetId);
        return { data: task };
      },
      {
        params: t.Object({ assetId: t.String() }),
        detail: { summary: "Get legal task details", tags: ["Notary"] },
      },
    )

    // --- Dashboard (admin-accessible via API Key + Bearer) ---

    .get(
      "/dashboard",
      async () => {
        const roundsResult = await service.listRounds(undefined, { limit: 100, offset: 0, sortOrder: "desc" });
        const tasksResult = await service.listLegalTasks(undefined, { limit: 100, offset: 0, sortOrder: "desc" });
        const allRounds = roundsResult.items;
        const allTasks = tasksResult.items;

        const activeRounds = allRounds.filter(r => r.status === "active");
        const finalizedRounds = allRounds.filter(r => r.status === "finalized");
        const availableTasks = allTasks.filter(t => t.status === "available");
        const claimedTasks = allTasks.filter(t => t.status === "claimed");
        const completedTasks = allTasks.filter(t => t.status === "completed");

        return {
          data: {
            rounds: {
              total: allRounds.length,
              active: activeRounds.length,
              finalized: finalizedRounds.length,
            },
            legalTasks: {
              total: allTasks.length,
              available: availableTasks.length,
              claimed: claimedTasks.length,
              completed: completedTasks.length,
            },
            recentRounds: activeRounds.slice(0, 10),
            recentTasks: allTasks.slice(0, 10),
          },
        };
      },
      {
        detail: {
          summary: "Notary dashboard (admin)",
          description: "Aggregated stats for notary rounds and legal tasks. Uses standard API Key + Bearer auth.",
          tags: ["Notary"],
        },
      },
    );
}

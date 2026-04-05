import { Elysia, t } from "elysia";
import type { AppraisalService } from "../services/appraisal.service";
import type { AppraisalRoundStatus } from "../../../shared/types";
import { domainErrorHandler } from "../../../shared/domain-error-handler";
import { parsePagination, PaginationQuery, paginatedResponse } from "../../../shared/pagination";

export function appraisalRoutes(service: AppraisalService) {
  return new Elysia({ prefix: "/api/v1/appraisals" })
    .use(domainErrorHandler)
    .get(
      "/rounds",
      async ({ query }) => {
        const pagination = parsePagination(query);
        const filter = query.status ? { status: query.status as AppraisalRoundStatus } : undefined;
        const result = await service.listRounds(filter, pagination);
        return paginatedResponse(result);
      },
      {
        query: t.Object({
          ...PaginationQuery,
          status: t.Optional(t.String()),
        }),
        detail: { summary: "List appraisal rounds", tags: ["Appraisal"] },
      },
    )
    .post(
      "/rounds",
      async ({ body }) => {
        await service.startRound(body.assetId, body.requiredAppraisals, new Date(body.commitDeadline));
        return { data: { ok: true } };
      },
      {
        body: t.Object({
          assetId: t.String(),
          requiredAppraisals: t.Number(),
          commitDeadline: t.String(),
        }),
        detail: { summary: "Start appraisal round", tags: ["Appraisal"] },
      },
    )
    .post(
      "/commit",
      async ({ body }) => {
        await service.submitCommitment(body.assetId, body.appraiser, body.commitmentHash, body.stakeLamports);
        return { data: { ok: true } };
      },
      {
        body: t.Object({
          assetId: t.String(),
          appraiser: t.String(),
          commitmentHash: t.String(),
          stakeLamports: t.Number(),
        }),
        detail: { summary: "Submit appraisal commitment", tags: ["Appraisal"] },
      },
    )
    .post(
      "/reveal",
      async ({ body }) => {
        await service.revealAppraisal(body.assetId, body.appraiser, body.price, body.minHolders, body.salt);
        return { data: { ok: true } };
      },
      {
        body: t.Object({
          assetId: t.String(),
          appraiser: t.String(),
          price: t.Number(),
          minHolders: t.Number(),
          salt: t.String(),
        }),
        detail: { summary: "Reveal appraisal", tags: ["Appraisal"] },
      },
    )
    .post(
      "/:assetId/finalize",
      async ({ params }) => {
        await service.finalizeAppraisal(params.assetId);
        return { data: { ok: true } };
      },
      {
        params: t.Object({ assetId: t.String() }),
        detail: { summary: "Finalize appraisal round", tags: ["Appraisal"] },
      },
    )
    .get(
      "/:assetId/round",
      async ({ params }) => {
        const round = await service.getRound(params.assetId);
        return { data: round };
      },
      {
        params: t.Object({ assetId: t.String() }),
        detail: { summary: "Get appraisal round", tags: ["Appraisal"] },
      },
    )
    .get(
      "/:assetId/commits",
      async ({ params }) => {
        const commits = await service.getCommitsForRound(params.assetId);
        return { data: commits };
      },
      {
        params: t.Object({ assetId: t.String() }),
        detail: { summary: "Get commits for round", tags: ["Appraisal"] },
      },
    );
}

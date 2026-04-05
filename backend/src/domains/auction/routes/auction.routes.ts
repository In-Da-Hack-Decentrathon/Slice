import { Elysia, t } from "elysia";
import type { AuctionService } from "../services/auction.service";
import type { IAssetRepository } from "../../asset/repositories/asset.repository";
import type { CampaignStatus, BuyoutStatus } from "../../../shared/types";
import { domainErrorHandler } from "../../../shared/domain-error-handler";
import { parsePagination, PaginationQuery, paginatedResponse } from "../../../shared/pagination";

/** Asset preview fields attached to campaign/buyout list items. */
interface AssetPreview {
  assetId: string;
  description: string;
  status: string;
  photos?: string[];
  characteristics?: Record<string, string>;
  currentOwner: string;
}

async function enrichWithAssets<T extends { assetId: string }>(
  items: T[],
  assetRepo?: IAssetRepository,
): Promise<(T & { asset?: AssetPreview })[]> {
  if (!assetRepo) return items.map(i => ({ ...i, asset: undefined }));
  const assetIds = [...new Set(items.map(i => i.assetId))];
  const assets = new Map<string, AssetPreview>();
  await Promise.all(assetIds.map(async id => {
    const a = await assetRepo.findById(id).catch(() => null);
    if (a) assets.set(id, {
      assetId: a.assetId,
      description: a.description,
      status: a.status,
      photos: a.photos?.slice(0, 2),
      characteristics: a.characteristics,
      currentOwner: a.currentOwner,
    });
  }));
  return items.map(i => ({ ...i, asset: assets.get(i.assetId) }));
}

export function auctionRoutes(service: AuctionService, assetRepo?: IAssetRepository) {
  return new Elysia({ prefix: "/api/v1/auctions" })
    .use(domainErrorHandler)

    // --- Campaigns ---

    .get(
      "/campaigns",
      async ({ query }) => {
        const pagination = parsePagination(query);
        const filter = query.status ? { status: query.status as CampaignStatus } : undefined;
        const result = await service.listCampaigns(filter, pagination);
        const enriched = await enrichWithAssets(result.items, assetRepo);
        return { data: enriched, pagination: { total: result.total, limit: result.limit, offset: result.offset, hasMore: result.hasMore } };
      },
      {
        query: t.Object({
          ...PaginationQuery,
          status: t.Optional(t.String()),
        }),
        detail: { summary: "List funding campaigns", tags: ["Auction"] },
      },
    )

    .post(
      "/campaigns",
      async ({ body }) => {
        const campaign = await service.createCampaign(
          body.assetId,
          new Date(body.endTime),
          body.paymentMint,
        );
        return { data: campaign };
      },
      {
        body: t.Object({
          assetId: t.String(),
          endTime: t.String(),
          paymentMint: t.String(),
        }),
        detail: { tags: ["Auction"] },
      },
    )

    .post(
      "/campaigns/:assetId/invest",
      async ({ params, body }) => {
        await service.invest(params.assetId, body.investor, body.amount);
        return { data: { ok: true } };
      },
      {
        params: t.Object({ assetId: t.String() }),
        body: t.Object({
          investor: t.String(),
          amount: t.Number(),
        }),
        detail: { tags: ["Auction"] },
      },
    )

    .post(
      "/campaigns/:assetId/close",
      async ({ params }) => {
        await service.closeFunding(params.assetId);
        return { data: { ok: true } };
      },
      {
        params: t.Object({ assetId: t.String() }),
        detail: { tags: ["Auction"] },
      },
    )

    .post(
      "/campaigns/:assetId/refund",
      async ({ params, body }) => {
        await service.refundInvestor(params.assetId, body.investor);
        return { data: { ok: true } };
      },
      {
        params: t.Object({ assetId: t.String() }),
        body: t.Object({
          investor: t.String(),
        }),
        detail: { tags: ["Auction"] },
      },
    )

    .get(
      "/campaigns/:assetId",
      async ({ params }) => {
        const campaign = await service.getCampaign(params.assetId);
        const [enriched] = await enrichWithAssets([campaign], assetRepo);
        return { data: enriched };
      },
      {
        params: t.Object({ assetId: t.String() }),
        detail: { tags: ["Auction"] },
      },
    )

    .get(
      "/campaigns/:assetId/investors",
      async ({ params }) => {
        const investors = await service.listInvestors(params.assetId);
        return { data: investors };
      },
      {
        params: t.Object({ assetId: t.String() }),
        detail: { summary: "List investors for a campaign", tags: ["Auction"] },
      },
    )

    // --- Buyouts ---

    .get(
      "/buyouts",
      async ({ query }) => {
        const pagination = parsePagination(query);
        const filter: { status?: BuyoutStatus; assetId?: string } = {};
        if (query.status) filter.status = query.status as BuyoutStatus;
        if (query.assetId) filter.assetId = query.assetId;
        const result = await service.listBuyouts(
          Object.keys(filter).length > 0 ? filter : undefined,
          pagination,
        );
        const enriched = await enrichWithAssets(result.items, assetRepo);
        return { data: enriched, pagination: { total: result.total, limit: result.limit, offset: result.offset, hasMore: result.hasMore } };
      },
      {
        query: t.Object({
          ...PaginationQuery,
          status: t.Optional(t.String()),
          assetId: t.Optional(t.String()),
        }),
        detail: { summary: "List buyout auctions", tags: ["Auction"] },
      },
    )

    .post(
      "/buyouts",
      async ({ body }) => {
        const buyout = await service.proposeBuyout(
          body.assetId,
          body.buyoutId,
          body.offerPerToken,
          new Date(body.voteDeadline),
          body.quorumBps,
          body.paymentMint,
        );
        return { data: buyout };
      },
      {
        body: t.Object({
          assetId: t.String(),
          buyoutId: t.String(),
          offerPerToken: t.Number(),
          voteDeadline: t.String(),
          quorumBps: t.Number(),
          paymentMint: t.String(),
        }),
        detail: { tags: ["Auction"] },
      },
    )

    .post(
      "/buyouts/:assetId/:buyoutId/vote",
      async ({ params, body }) => {
        await service.voteBuyout(params.assetId, params.buyoutId, body.voter, body.approve);
        return { data: { ok: true } };
      },
      {
        params: t.Object({ assetId: t.String(), buyoutId: t.String() }),
        body: t.Object({
          voter: t.String(),
          approve: t.Boolean(),
        }),
        detail: { tags: ["Auction"] },
      },
    )

    .post(
      "/buyouts/:assetId/:buyoutId/finalize",
      async ({ params }) => {
        await service.finalizeBuyout(params.assetId, params.buyoutId);
        return { data: { ok: true } };
      },
      {
        params: t.Object({ assetId: t.String(), buyoutId: t.String() }),
        detail: { tags: ["Auction"] },
      },
    )

    .get(
      "/buyouts/:assetId/:buyoutId",
      async ({ params }) => {
        const buyout = await service.getBuyout(params.assetId, params.buyoutId);
        return { data: buyout };
      },
      {
        params: t.Object({ assetId: t.String(), buyoutId: t.String() }),
        detail: { tags: ["Auction"] },
      },
    )

    .get(
      "/buyouts/:assetId/:buyoutId/votes",
      async ({ params }) => {
        const votes = await service.listVotes(params.assetId, params.buyoutId);
        return { data: votes };
      },
      {
        params: t.Object({ assetId: t.String(), buyoutId: t.String() }),
        detail: { summary: "List votes for a buyout auction", tags: ["Auction"] },
      },
    );
}

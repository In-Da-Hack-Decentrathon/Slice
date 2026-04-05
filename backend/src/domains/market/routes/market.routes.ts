import { Elysia, t } from "elysia";
import type { MarketService } from "../services/market.service";
import type { IAssetRepository } from "../../asset/repositories/asset.repository";
import { domainErrorHandler } from "../../../shared/domain-error-handler";
import { parsePagination, PaginationQuery, paginatedResponse } from "../../../shared/pagination";

interface AssetPreview {
  assetId: string;
  description: string;
  status: string;
  photos?: string[];
  characteristics?: Record<string, string>;
  currentOwner: string;
}

async function enrichMarketsWithAssets<T extends { assetId: string }>(
  items: T[],
  assetRepo?: IAssetRepository,
): Promise<(T & { asset?: AssetPreview })[]> {
  if (!assetRepo) return items.map(i => ({ ...i, asset: undefined }));
  const ids = [...new Set(items.map(i => i.assetId))];
  const assets = new Map<string, AssetPreview>();
  await Promise.all(ids.map(async id => {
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

export function marketRoutes(service: MarketService, assetRepo?: IAssetRepository) {
  return new Elysia({ prefix: "/api/v1/markets" })
    .use(domainErrorHandler)
    .get(
      "/",
      async ({ query }) => {
        const pagination = parsePagination(query);
        const filter: { paused?: boolean } = {};
        if (query.paused !== undefined) filter.paused = query.paused;
        const result = await service.listMarkets(
          Object.keys(filter).length > 0 ? filter : undefined,
          pagination,
        );
        const enriched = await enrichMarketsWithAssets(result.items, assetRepo);
        return { data: enriched, pagination: { total: result.total, limit: result.limit, offset: result.offset, hasMore: result.hasMore } };
      },
      {
        query: t.Object({
          ...PaginationQuery,
          paused: t.Optional(t.Boolean()),
        }),
        detail: { summary: "List markets", tags: ["Market"] },
      },
    )
    .post(
      "/",
      async ({ body }) => {
        const config = await service.initializeMarket(
          body.fractionMint,
          body.assetId,
          body.quoteMint,
          body.settlementAuthority,
        );
        return { data: config };
      },
      {
        body: t.Object({
          fractionMint: t.String(),
          assetId: t.String(),
          quoteMint: t.String(),
          settlementAuthority: t.String(),
        }),
        detail: { summary: "Initialize market", tags: ["Market"] },
      },
    )
    .post(
      "/:fractionMint/settle",
      async ({ params, body }) => {
        await service.settleTrades(
          params.fractionMint,
          body.batchId,
          body.tradesCount,
          body.totalVolume,
        );
        return { data: { ok: true } };
      },
      {
        params: t.Object({
          fractionMint: t.String(),
        }),
        body: t.Object({
          batchId: t.String(),
          tradesCount: t.Number(),
          totalVolume: t.Number(),
        }),
        detail: { summary: "Settle trades batch", tags: ["Market"] },
      },
    )
    .post(
      "/:fractionMint/pause",
      async ({ params, body }) => {
        await service.pauseMarket(params.fractionMint, body.paused);
        return { data: { ok: true } };
      },
      {
        params: t.Object({
          fractionMint: t.String(),
        }),
        body: t.Object({
          paused: t.Boolean(),
        }),
        detail: { summary: "Pause or unpause market", tags: ["Market"] },
      },
    )
    .get(
      "/:fractionMint",
      async ({ params }) => {
        const config = await service.getMarketConfig(params.fractionMint);
        if (config) {
          const [enriched] = await enrichMarketsWithAssets([config], assetRepo);
          return { data: enriched };
        }
        return { data: config };
      },
      {
        params: t.Object({
          fractionMint: t.String(),
        }),
        detail: { summary: "Get market config", tags: ["Market"] },
      },
    )
    .get(
      "/:fractionMint/settlements/:batchId",
      async ({ params }) => {
        const batch = await service.getSettlementBatch(params.fractionMint, params.batchId);
        return { data: batch };
      },
      {
        params: t.Object({
          fractionMint: t.String(),
          batchId: t.String(),
        }),
        detail: { summary: "Get settlement batch", tags: ["Market"] },
      },
    );
}

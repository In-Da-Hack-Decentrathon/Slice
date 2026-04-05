import { Elysia, t } from "elysia";
import type { ExplorerService } from "../explorer.service";
import { DomainError } from "../../../shared/errors";

export function explorerRoutes(service: ExplorerService) {
  return new Elysia({ prefix: "/api/v1" })
    .onError(({ error, set }) => {
      if (error instanceof DomainError) {
        set.status = error.statusCode;
        return { error: error.message };
      }
    })
    .get(
      "/explorer/search",
      async ({ query }) => {
        const depth = Math.min(Math.max(Number(query.depth) || 3, 1), 100);
        const result = await service.search(query.q, depth);
        return result;
      },
      {
        query: t.Object({
          q: t.String({ minLength: 1 }),
          depth: t.Optional(t.Number({ minimum: 1, maximum: 100 })),
        }),
        detail: {
          summary: "Search blockchain explorer — find entity and all related data",
          description: "Search by wallet, asset ID, agreement ID, or fraction mint. Returns a nested tree of related entities up to the specified depth.",
          tags: ["Explorer"],
        },
      },
    );
}

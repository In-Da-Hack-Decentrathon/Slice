import { Elysia, t } from "elysia";
import type { VaultService } from "../services/vault.service";
import type { VaultStatus } from "../../../shared/types";
import { domainErrorHandler } from "../../../shared/domain-error-handler";
import { parsePagination, PaginationQuery, paginatedResponse } from "../../../shared/pagination";

export function vaultRoutes(service: VaultService) {
  return new Elysia({ prefix: "/api/v1/vaults" })
    .use(domainErrorHandler)
    .get(
      "/",
      async ({ query }) => {
        const pagination = parsePagination(query);
        const filter = query.status ? { status: query.status as VaultStatus } : undefined;
        const result = await service.listVaults(filter, pagination);
        return paginatedResponse(result);
      },
      {
        query: t.Object({
          ...PaginationQuery,
          status: t.Optional(t.String()),
        }),
        detail: { summary: "List vaults", tags: ["Vault"] },
      },
    )
    .post(
      "/",
      async ({ body }) => {
        const vault = await service.initializeVault(body.assetId, body.totalSupply);
        return { data: vault };
      },
      {
        body: t.Object({
          assetId: t.String(),
          totalSupply: t.Number(),
        }),
        detail: { summary: "Initialize vault", tags: ["Vault"] },
      },
    )
    .get(
      "/:assetId",
      async ({ params }) => {
        const vault = await service.getVault(params.assetId);
        return { data: vault };
      },
      {
        params: t.Object({
          assetId: t.String(),
        }),
        detail: { summary: "Get vault by asset ID", tags: ["Vault"] },
      },
    )
    .delete(
      "/:assetId",
      async ({ params }) => {
        await service.dissolveVault(params.assetId);
        return { data: { ok: true } };
      },
      {
        params: t.Object({
          assetId: t.String(),
        }),
        detail: { summary: "Dissolve vault", tags: ["Vault"] },
      },
    );
}

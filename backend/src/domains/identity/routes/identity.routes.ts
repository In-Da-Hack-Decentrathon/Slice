import { Elysia, t } from "elysia";
import type { IdentityService } from "../services/identity.service";
import { DomainError } from "../../../shared/errors";
import { Role } from "../../../shared/types";
import { parseWithoutCache } from "../../../shared/with-cache-query";
import { parsePagination, PaginationQuery, paginatedResponse } from "../../../shared/pagination";
import { adminGuard } from "../../../shared/admin-guard";

const WithoutCache = { withoutCache: t.Optional(t.String()) };

export function identityRoutes(service: IdentityService) {
  return new Elysia({ prefix: "/api/v1" })
    .onError(({ error, set }) => {
      if (error instanceof DomainError) {
        set.status = error.statusCode;
        return { error: error.message };
      }
    })
    .post(
      "/users/register",
      async ({ body }) => {
        const user = await service.registerUser(body.wallet, body.nameHash);
        return { data: user };
      },
      {
        body: t.Object({ wallet: t.String(), nameHash: t.String() }),
        detail: { summary: "Register user (Oracle)", tags: ["Identity"] },
      },
    )
    .get(
      "/users/search",
      async ({ query }) => {
        const pagination = parsePagination(query);
        const result = await service.searchUsers({
          q: query.q,
          role: query.role as Role | undefined,
          ...pagination,
        });
        // Enrich each user with email
        const enriched = await Promise.all(
          result.items.map(async (user) => ({
            ...user,
            email: await service.getEmailForWallet(user.wallet),
          })),
        );
        return paginatedResponse({ ...result, items: enriched });
      },
      {
        query: t.Object({
          q: t.Optional(t.String()),
          role: t.Optional(t.String()),
          ...PaginationQuery,
        }),
        detail: { summary: "Search users by name/wallet (includes email)", tags: ["Identity"] },
      },
    )
    .get(
      "/users/by-role/:role",
      async ({ params, query }) => {
        const pagination = parsePagination(query);
        const result = await service.searchUsers({
          role: params.role as Role,
          ...pagination,
        });
        const enriched = await Promise.all(
          result.items.map(async (user) => ({
            ...user,
            email: await service.getEmailForWallet(user.wallet),
          })),
        );
        return paginatedResponse({ ...result, items: enriched });
      },
      {
        params: t.Object({ role: t.String() }),
        query: t.Object({ ...PaginationQuery }),
        detail: { summary: "List users by role", tags: ["Identity"] },
      },
    )
    .get(
      "/users/verifiers",
      async ({ query }) => {
        const verifiers = await service.listVerifiers({
          withoutCache: parseWithoutCache(query),
        });
        return { data: verifiers };
      },
      {
        query: t.Object(WithoutCache),
        detail: { summary: "List all verifiers", tags: ["Identity"] },
      },
    )
    .get(
      "/users/:wallet",
      async ({ params, query }) => {
        const user = await service.getUserByWallet(params.wallet, {
          withoutCache: parseWithoutCache(query),
        });
        const email = await service.getEmailForWallet(params.wallet);
        return { data: { ...user, email } };
      },
      {
        params: t.Object({ wallet: t.String() }),
        query: t.Object(WithoutCache),
        detail: { summary: "Get user profile (includes email)", tags: ["Identity"] },
      },
    )
    .use(adminGuard)
    .post(
      "/users/grant-verifier",
      async ({ body }) => {
        const user = await service.grantVerifierRole(body.wallet);
        return { data: user };
      },
      {
        body: t.Object({ wallet: t.String() }),
        detail: { summary: "Grant verifier role (Admin)", tags: ["Identity"] },
      },
    )
    .post(
      "/users/:wallet/role",
      async ({ params, body }) => {
        const user = await service.grantRole(params.wallet, body.role);
        return { data: user };
      },
      {
        params: t.Object({ wallet: t.String() }),
        body: t.Object({ role: t.Enum(Role) }),
        detail: { summary: "Grant role (Admin)", tags: ["Identity"] },
      },
    )
    .get(
      "/users/:wallet/reputation",
      async ({ params }) => {
        const reputation = await service.getReputation(params.wallet);
        return { data: reputation };
      },
      {
        params: t.Object({ wallet: t.String() }),
        detail: { summary: "Get user reputation", tags: ["Identity"] },
      },
    )
    .post(
      "/keys/add",
      async ({ body }) => {
        const record = await service.addPublicKey(
          body.ownerWallet, body.publicKeyHash, body.rightGrantedBy, body.publicKey,
        );
        return { data: record };
      },
      {
        body: t.Object({
          ownerWallet: t.String(), publicKeyHash: t.String(),
          rightGrantedBy: t.String(), publicKey: t.String(),
        }),
        detail: { summary: "Bind public key", tags: ["Identity"] },
      },
    )
    .get(
      "/keys/:pubkey/owner",
      async ({ params, query }) => {
        const record = await service.getKeyOwner(params.pubkey, {
          withoutCache: parseWithoutCache(query),
        });
        return { data: record };
      },
      {
        params: t.Object({ pubkey: t.String() }),
        query: t.Object(WithoutCache),
        detail: { summary: "Get key owner", tags: ["Identity"] },
      },
    )
    .post(
      "/kyc/attest",
      async ({ body }) => {
        const attestation = await service.createKycAttestation(
          body.wallet, body.provider, body.statusHash, new Date(body.expiresAt),
        );
        return { data: attestation };
      },
      {
        body: t.Object({
          wallet: t.String(), provider: t.Number(),
          statusHash: t.String(), expiresAt: t.String(),
        }),
        detail: { summary: "Create KYC attestation (Oracle)", tags: ["KYC"] },
      },
    )
    .get(
      "/kyc/:wallet",
      async ({ params, query }) => {
        const attestations = await service.getKycStatus(params.wallet, {
          withoutCache: parseWithoutCache(query),
        });
        return { data: attestations };
      },
      {
        params: t.Object({ wallet: t.String() }),
        query: t.Object(WithoutCache),
        detail: { summary: "List KYC attestations", tags: ["KYC"] },
      },
    )
    .get(
      "/kyc/:wallet/valid",
      async ({ params, query }) => {
        const isValid = await service.isKycValid(params.wallet, {
          withoutCache: parseWithoutCache(query),
        });
        return { data: { isValid } };
      },
      {
        params: t.Object({ wallet: t.String() }),
        query: t.Object(WithoutCache),
        detail: { summary: "Check KYC validity", tags: ["KYC"] },
      },
    )
    .post(
      "/kyc/revoke",
      async ({ body }) => {
        await service.revokeKycAttestation(body.wallet, body.provider);
        return { data: { ok: true } };
      },
      {
        body: t.Object({ wallet: t.String(), provider: t.Number() }),
        detail: { summary: "Revoke KYC attestation (Oracle)", tags: ["KYC"] },
      },
    );
}

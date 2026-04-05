import { Elysia, t } from "elysia";
import type { AuthService, WalletProof } from "../services/auth.service";
import { DomainError, ValidationError } from "../../../shared/errors";
import { parsePagination, PaginationQuery, paginatedResponse } from "../../../shared/pagination";

function parseWeb3Proof(body: {
  challengeId?: string;
  signature?: string;
  cluster?: string;
}): WalletProof | undefined {
  const hasC = body.challengeId != null && body.challengeId !== "";
  const hasS = body.signature != null && body.signature !== "";
  if (hasC !== hasS) {
    throw new ValidationError("challengeId and signature must both be provided for verified wallet sign-in");
  }
  if (hasC && hasS) {
    return {
      challengeId: body.challengeId!,
      signature: body.signature!,
      cluster: body.cluster,
    };
  }
  return undefined;
}

export function authRoutes(service: AuthService) {
  return new Elysia({ prefix: "/api/v1/auth" })
    .onError(({ error, set }) => {
      if (error instanceof DomainError) {
        set.status = error.statusCode;
        return { error: error.message };
      }
    })
    // --- TOTP flow (simple users) ---
    .post(
      "/register/totp",
      async ({ body }) => {
        const { account, totpUri } = await service.registerWithTotp(body.email);
        return {
          data: {
            accountId: account.id,
            email: account.email,
            walletAddress: account.walletAddress,
            walletType: account.walletType,
            totpUri, // client shows QR code from this URI
          },
        };
      },
      {
        body: t.Object({ email: t.String() }),
        detail: { summary: "Register with TOTP (simple user)", tags: ["Auth"] },
      },
    )
    .post(
      "/verify-totp",
      async ({ body, set }) => {
        const session = await service.verifyTotpSetup(body.email, body.code);
        set.headers["Set-Cookie"] = `slide_token=${session.token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.floor((session.expiresAt.getTime() - Date.now()) / 1000)}`;
        return { data: { token: session.token, expiresAt: session.expiresAt } };
      },
      {
        body: t.Object({ email: t.String(), code: t.String() }),
        detail: { summary: "Verify TOTP setup (enter code from authenticator)", tags: ["Auth"] },
      },
    )
    .post(
      "/login/totp",
      async ({ body, set }) => {
        const session = await service.loginWithTotp(body.email, body.code);
        set.headers["Set-Cookie"] = `slide_token=${session.token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.floor((session.expiresAt.getTime() - Date.now()) / 1000)}`;
        return { data: { token: session.token, expiresAt: session.expiresAt } };
      },
      {
        body: t.Object({ email: t.String(), code: t.String() }),
        detail: { summary: "Login with TOTP", tags: ["Auth"] },
      },
    )
    // --- Web3 / wallet connect (Story 2) ---
    .post(
      "/wallet/challenge",
      async ({ body }) => {
        const ch = service.createWalletChallenge({
          intent: body.intent,
          walletAddress: body.walletAddress,
          email: body.email,
        });
        return {
          data: {
            challengeId: ch.challengeId,
            message: ch.message,
            expiresAt: ch.expiresAt.toISOString(),
          },
        };
      },
      {
        body: t.Object({
          intent: t.Union([t.Literal("login"), t.Literal("register")]),
          walletAddress: t.String(),
          email: t.Optional(t.String()),
        }),
        detail: {
          summary: "Create sign-in message for wallet (SIWS-style)",
          description:
            "Use intent `register` with `email` for first-time wallet registration. Sign `message` with the wallet, then call register/web3 or login/web3 with challengeId + signature.",
          tags: ["Auth"],
        },
      },
    )
    .get(
      "/wallet/networks",
      () => {
        const info = service.getWalletNetworkInfo();
        return { data: info };
      },
      {
        detail: {
          summary: "Supported Solana clusters and server default",
          tags: ["Auth"],
        },
      },
    )
    .post(
      "/wallet/validate-network",
      async ({ body }) => {
        const result = service.validateWalletNetworkCluster(body.cluster);
        return { data: result };
      },
      {
        body: t.Object({ cluster: t.String() }),
        detail: {
          summary: "Check if a wallet cluster is allowed (unsupported-network UX)",
          tags: ["Auth"],
        },
      },
    )
    .post(
      "/register/web3",
      async ({ body }) => {
        const proof = parseWeb3Proof(body);
        const { account, session } = await service.registerWithWeb3(body.email, body.walletAddress, proof);
        return {
          data: {
            accountId: account.id,
            walletAddress: account.walletAddress,
            walletType: account.walletType,
            token: session.token,
            expiresAt: session.expiresAt,
            connectedCluster: session.connectedCluster,
          },
        };
      },
      {
        body: t.Object({
          email: t.String(),
          walletAddress: t.String(),
          challengeId: t.Optional(t.String()),
          signature: t.Optional(t.String()),
          cluster: t.Optional(t.String()),
        }),
        detail: {
          summary: "Register with Web3 wallet (advanced user)",
          description: "Optional challengeId + signature from /wallet/challenge for verified ownership.",
          tags: ["Auth"],
        },
      },
    )
    .post(
      "/login/web3",
      async ({ body }) => {
        const proof = parseWeb3Proof(body);
        const session = await service.loginWithWeb3(body.walletAddress, proof);
        return {
          data: {
            token: session.token,
            expiresAt: session.expiresAt,
            connectedCluster: session.connectedCluster,
          },
        };
      },
      {
        body: t.Object({
          walletAddress: t.String(),
          challengeId: t.Optional(t.String()),
          signature: t.Optional(t.String()),
          cluster: t.Optional(t.String()),
        }),
        detail: {
          summary: "Login with Web3 wallet (reconnect)",
          description: "Optional challengeId + signature from /wallet/challenge for verified wallet connect.",
          tags: ["Auth"],
        },
      },
    )
    // --- Onboarding / session (Story 1) ---
    .get(
      "/onboarding/data-collection",
      () => ({
        data: service.getOnboardingDataCollectionDisclosure(),
      }),
      {
        detail: {
          summary: "Identity data collection disclosure (plain language)",
          description:
            "Structured copy for the onboarding checklist: what is collected and why. Safe to cache on the client.",
          tags: ["Auth"],
        },
      },
    )
    .get(
      "/session",
      async ({ headers }) => {
        const token = extractBearer(headers.authorization);
        const status = await service.getSessionStatus(token);
        return { data: status };
      },
      {
        detail: {
          summary: "Session status for return visits (no email)",
          description:
            "Use stored Bearer token to detect a valid session, expiry, onboarding completion, and bound wallet cluster without loading full profile.",
          tags: ["Auth"],
        },
      },
    )
    // --- Common ---
    .get(
      "/me",
      async ({ headers }) => {
        const token = extractBearer(headers.authorization);
        const { account, connectedCluster, isAdmin } = await service.getSessionContext(token);
        return {
          data: {
            id: account.id,
            email: account.email,
            authMethod: account.authMethod,
            wallets: (account.wallets ?? []).map((w) => ({
              address: w.walletAddress,
              type: w.walletType,
              isPrimary: w.isPrimary,
            })),
            walletAddress: account.walletAddress, // deprecated — use wallets[]
            walletType: account.walletType, // deprecated — use wallets[]
            connectedCluster,
            isAdmin,
            createdAt: account.createdAt.toISOString(),
          },
        };
      },
      {
        detail: { summary: "Get current user profile (email-first, multi-wallet)", tags: ["Auth"] },
      },
    )
    // --- Wallet management ---
    .post(
      "/wallets/add",
      async ({ headers, body }) => {
        const token = extractBearer(headers.authorization);
        const account = await service.validateSession(token);
        const proof = body.challengeId && body.signature
          ? { challengeId: body.challengeId, signature: body.signature, cluster: body.cluster }
          : undefined;
        const wallet = await service.addWallet(
          account.id,
          body.walletAddress,
          body.walletType as "custodial" | "external",
          null,
          proof,
        );
        return {
          data: {
            id: wallet.id,
            address: wallet.walletAddress,
            type: wallet.walletType,
            isPrimary: wallet.isPrimary,
          },
        };
      },
      {
        body: t.Object({
          walletAddress: t.String(),
          walletType: t.Union([t.Literal("custodial"), t.Literal("external")]),
          challengeId: t.Optional(t.String()),
          signature: t.Optional(t.String()),
          cluster: t.Optional(t.String()),
        }),
        detail: {
          summary: "Link additional wallet to account",
          description: "Requires Bearer token. For external wallets, provide challengeId + signature from /wallet/challenge.",
          tags: ["Auth"],
        },
      },
    )
    .delete(
      "/wallets/:walletAddress",
      async ({ headers, params }) => {
        const token = extractBearer(headers.authorization);
        const account = await service.validateSession(token);
        await service.removeWallet(account.id, params.walletAddress);
        return { data: { ok: true } };
      },
      {
        params: t.Object({ walletAddress: t.String() }),
        detail: {
          summary: "Unlink wallet from account (cannot remove primary)",
          tags: ["Auth"],
        },
      },
    )
    .put(
      "/wallets/:walletAddress/primary",
      async ({ headers, params }) => {
        const token = extractBearer(headers.authorization);
        const account = await service.validateSession(token);
        await service.setPrimaryWallet(account.id, params.walletAddress);
        return { data: { ok: true } };
      },
      {
        params: t.Object({ walletAddress: t.String() }),
        detail: {
          summary: "Set wallet as primary",
          tags: ["Auth"],
        },
      },
    )
    .post(
      "/logout",
      async ({ headers }) => {
        const token = extractBearer(headers.authorization);
        await service.logout(token);
        return { data: { ok: true } };
      },
      {
        detail: { summary: "Logout (invalidate session)", tags: ["Auth"] },
      },
    );
}

/**
 * Email-first account search routes.
 * Mounted separately at /api/v1/accounts.
 */
export function accountRoutes(service: AuthService) {
  return new Elysia({ prefix: "/api/v1/accounts" })
    .onError(({ error, set }) => {
      if (error instanceof DomainError) {
        set.status = error.statusCode;
        return { error: error.message };
      }
    })
    .get(
      "/search",
      async ({ query }) => {
        const pagination = parsePagination(query);
        const q = query.q ?? "";
        const { accounts, total } = await service.searchAccounts(q, pagination.limit, pagination.offset);
        return paginatedResponse({
          items: accounts.map(formatAccountResponse),
          total,
          limit: pagination.limit,
          offset: pagination.offset,
          hasMore: pagination.offset + pagination.limit < total,
        });
      },
      {
        query: t.Object({
          q: t.Optional(t.String()),
          ...PaginationQuery,
        }),
        detail: { summary: "Search accounts by email (email-first)", tags: ["Auth"] },
      },
    )
    .get(
      "/:email",
      async ({ params }) => {
        const account = await service.getAccountByEmail(params.email);
        return { data: formatAccountResponse(account) };
      },
      {
        params: t.Object({ email: t.String() }),
        detail: { summary: "Get account profile by email (email-first)", tags: ["Auth"] },
      },
    );
}

function formatAccountResponse(account: {
  email: string;
  wallets?: { walletAddress: string; walletType: string; isPrimary: boolean }[];
  walletAddress?: string;
  walletType?: string;
}) {
  return {
    email: account.email,
    wallets: (account.wallets ?? []).map((w) => ({
      address: w.walletAddress,
      type: w.walletType,
      isPrimary: w.isPrimary,
    })),
  };
}

function extractBearer(header?: string | null): string {
  if (!header?.startsWith("Bearer ")) return "";
  return header.slice(7);
}

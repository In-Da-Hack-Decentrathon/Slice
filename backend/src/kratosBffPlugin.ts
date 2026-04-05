import { cors } from "@elysiajs/cors";
import { Elysia, t } from "elysia";
import {
  forwardRequestToKratos,
  identityIdFromWhoami,
  KRATOS_UNREACHABLE_CLIENT_MESSAGE,
  kratosBffEnabled,
  kratosWhoami,
  publicWhoamiForSession,
  syncVerifiedWalletTraitsToKratos,
  verifyKratosWebhookSecret,
} from "./kratos";
import { summarizeKratosWebhookPayload } from "./kratosWebhook";
import { buildWalletLinkMessage, verifyEip191PersonalSign } from "./walletLink";

const SESSION_COOKIE = "slide_session";
const WALLET_LINK_NONCE_TTL_MS = 10 * 60 * 1000;

/** Matches `web` MVP: mainnet + sepolia (see useEthereumWallet.ts). */
const SUPPORTED_CHAINS: Record<
  number,
  { name: string; userHint: string }
> = {
  1: {
    name: "Ethereum Mainnet",
    userHint: "Switch your wallet to Ethereum Mainnet, then try again.",
  },
  11155111: {
    name: "Sepolia",
    userHint: "Switch your wallet to the Sepolia test network, then try again.",
  },
};

type SessionRow = {
  visitorId: string;
  onboardingComplete: boolean;
  completedAt: string | null;
  /** Last client-reported wallet state for this session (not a cryptographic proof). */
  walletAddress: string | null;
  walletChainId: number | null;
  walletUpdatedAt: string | null;
  /** L2 subject from Kratos when `/sessions/whoami` succeeds (ADR STA-82 §4). */
  kratosIdentityId: string | null;
  /** Ephemeral sign-a-nonce flow (ADR STA-82 §6). */
  walletLinkNonce: string | null;
  walletLinkIssuedAt: string | null;
  walletLinkNonceExpiresAt: string | null;
  walletVerifiedAt: string | null;
  walletVerifiedAddress: string | null;
};

const sessions = new Map<string, SessionRow>();

function uuid(): string {
  return crypto.randomUUID();
}

function parseSessionCookie(cookieHeader: string | null): string | undefined {
  if (!cookieHeader) return undefined;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k === SESSION_COOKIE && v.length > 0) return v;
  }
  return undefined;
}

function sessionCookieHeader(sessionId: string): string {
  const maxAge = 60 * 60 * 24 * 90;
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${SESSION_COOKIE}=${sessionId}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

function getOrCreateSession(
  cookieHeader: string | null,
  setCookie: (v: string) => void,
): { sessionId: string; row: SessionRow } {
  let sid = parseSessionCookie(cookieHeader);
  if (sid && sessions.has(sid)) {
    const row = sessions.get(sid)!;
    row.walletLinkNonce ??= null;
    row.walletLinkIssuedAt ??= null;
    row.walletLinkNonceExpiresAt ??= null;
    row.walletVerifiedAt ??= null;
    row.walletVerifiedAddress ??= null;
    return { sessionId: sid, row };
  }
  sid = uuid();
  const row: SessionRow = {
    visitorId: uuid(),
    onboardingComplete: false,
    completedAt: null,
    walletAddress: null,
    walletChainId: null,
    walletUpdatedAt: null,
    kratosIdentityId: null,
    walletLinkNonce: null,
    walletLinkIssuedAt: null,
    walletLinkNonceExpiresAt: null,
    walletVerifiedAt: null,
    walletVerifiedAddress: null,
  };
  sessions.set(sid, row);
  setCookie(sessionCookieHeader(sid));
  return { sessionId: sid, row };
}

function isHexAddress(addr: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(addr);
}

function normalizeAddress(addr: string): string {
  return addr.toLowerCase();
}

function walletDerivedStatus(row: SessionRow): "disconnected" | "wrong_network" | "connected" {
  if (!row.walletAddress) return "disconnected";
  if (row.walletChainId == null || !SUPPORTED_CHAINS[row.walletChainId]) {
    return "wrong_network";
  }
  return "connected";
}

const PrivacyBody = t.Object({
  privacyAcknowledged: t.Boolean(),
});

const WalletReportBody = t.Object({
  address: t.Union([t.String(), t.Null()]),
  chainId: t.Union([t.Integer(), t.Null()]),
});

const WalletLinkVerifyBody = t.Object({
  message: t.String(),
  signature: t.String(),
  address: t.String(),
});

/** Production: set `CORS_ALLOWED_ORIGINS` (comma-separated) instead of reflecting any Origin. */
function parseCorsAllowlist(): string[] | null {
  const raw = process.env.CORS_ALLOWED_ORIGINS?.trim();
  if (!raw) return null;
  const list = raw
    .split(/[,;\s]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return list.length > 0 ? list : null;
}

const corsAllowlist = parseCorsAllowlist();
const corsOrigin: true | ((request: Request) => boolean) =
  corsAllowlist != null
    ? (request) => {
        const origin = request.headers.get("origin");
        if (origin == null || origin === "") return true;
        return corsAllowlist.includes(origin);
      }
    : true;

/**
 * Kratos BFF surface (STA-88 / ADR STA-82): proxy, session, onboarding, wallet link, webhook.
 * Mount on the main app alongside platform `/api/v1/*` routes.
 */
export function kratosBffPlugin() {
  return new Elysia({ name: "kratos-bff" })
    .use(
      cors({
        origin: corsOrigin,
        credentials: true,
        allowedHeaders: [
          "Content-Type",
          "Cookie",
          "Authorization",
          "Accept",
          "X-Requested-With",
          "X-Session-Token",
        ],
        exposeHeaders: ["Set-Cookie"],
      }),
    )
    .all("/v1/auth/kratos/*", async ({ request, set }) => {
    if (!kratosBffEnabled()) {
      set.status = 503;
      return {
        error: {
          code: "KRATOS_DISABLED",
          message: "Set KRATOS_ENABLED and KRATOS_PUBLIC_URL to enable the BFF proxy.",
        },
      };
    }
    return forwardRequestToKratos(request);
  })
  .post("/internal/kratos/webhook", async ({ request, set }) => {
    const secret = request.headers.get("x-kratos-webhook-secret");
    if (!verifyKratosWebhookSecret(secret)) {
      set.status = 401;
      return { error: { code: "WEBHOOK_UNAUTHORIZED", message: "Invalid or missing webhook secret." } };
    }
    let payload: unknown;
    try {
      payload = await request.json();
    } catch {
      set.status = 400;
      return { error: { code: "INVALID_JSON", message: "Expected JSON body." } };
    }
    const summary = summarizeKratosWebhookPayload(payload);
    /** Hook point: identity.created / identity.updated → sync traits, audit (ADR §6). */
    return {
      ok: true as const,
      received: true as const,
      eventType: summary.eventType,
      identityId: summary.identityId,
      hint:
        "Configure Kratos webhooks to POST here with header X-Kratos-Webhook-Secret matching KRATOS_WEBHOOK_SECRET.",
      payloadType: payload && typeof payload === "object" ? "object" : typeof payload,
    };
  })
  .derive(({ request, set }) => {
    const appendSetCookie = (value: string) => {
      const prev = set.headers["Set-Cookie"];
      if (!prev) {
        set.headers["Set-Cookie"] = value;
        return;
      }
      const next = Array.isArray(prev) ? [...prev, value] : [String(prev), value];
      set.headers["Set-Cookie"] = next as unknown as string;
    };
    const { sessionId, row } = getOrCreateSession(
      request.headers.get("cookie"),
      appendSetCookie,
    );
    return { sessionId, session: row };
  })
  .get("/v1/auth/session", async ({ request, session, set }) => {
    const who = await kratosWhoami(request.headers.get("cookie"));
    if (!who.ok) {
      set.status = 502;
      return {
        error: {
          code: "KRATOS_UNREACHABLE",
          message: KRATOS_UNREACHABLE_CLIENT_MESSAGE,
        },
      };
    }
    if (who.status === 200) {
      const kid = identityIdFromWhoami(who.json);
      if (kid) session.kratosIdentityId = kid;
      return {
        recognitionModel: "kratos_whoami" as const,
        visitorId: session.visitorId,
        kratosIdentityId: session.kratosIdentityId,
        walletVerified: Boolean(session.walletVerifiedAt),
        walletVerifiedAddress: session.walletVerifiedAddress,
        walletVerifiedAt: session.walletVerifiedAt,
        kratos: publicWhoamiForSession(who.json),
      };
    }
    return {
      authenticated: false as const,
      httpStatus: who.status,
      visitorId: session.visitorId,
      kratos: publicWhoamiForSession(who.json),
    };
  })
  .get("/v1/onboarding/status", ({ session }) => ({
    complete: session.onboardingComplete,
    recognitionModel: "server_session" as const,
    visitorId: session.visitorId,
    completedAt: session.completedAt,
    privacy: {
      collectedFields: [] as string[],
      purpose:
        "We store an anonymous session id and optional wallet connection metadata you send, so the app can recognize return visits and gate wallet-only actions.",
    },
  }))
  .post(
    "/v1/onboarding/complete",
    ({ session, body, set }) => {
      if (!body.privacyAcknowledged) {
        set.status = 400;
        return {
          error: {
            code: "PRIVACY_ACK_REQUIRED",
            message:
              "Please confirm you understand what we store before continuing.",
          },
        };
      }
      try {
        session.onboardingComplete = true;
        session.completedAt = new Date().toISOString();
      } catch {
        set.status = 503;
        return {
          error: {
            code: "STATE_UNAVAILABLE",
            message:
              "We could not save your onboarding state. Try again in a moment.",
          },
        };
      }
      return {
        ok: true as const,
        visitorId: session.visitorId,
        completedAt: session.completedAt,
        recognitionModel: "server_session" as const,
      };
    },
    { body: PrivacyBody },
  )
  .get("/v1/network/supported", () => ({
    chains: Object.entries(SUPPORTED_CHAINS).map(([id, meta]) => ({
      chainId: Number(id),
      name: meta.name,
    })),
  }))
  .get("/v1/network/validate", ({ query, set }) => {
    const id = Number(query.chainId);
    if (!Number.isFinite(id)) {
      set.status = 400;
      return {
        error: {
          code: "INVALID_CHAIN_ID",
          message: "Provide a numeric chainId query parameter.",
        },
      };
    }
    const meta = SUPPORTED_CHAINS[id];
    if (!meta) {
      return {
        supported: false as const,
        chainId: id,
        userMessage:
          "This network is not supported in the MVP demo. Switch to Ethereum Mainnet or Sepolia.",
        nextStep: "Use your wallet’s network menu or the in-app switch control.",
      };
    }
    return {
      supported: true as const,
      chainId: id,
      name: meta.name,
    };
  })
  .post(
    "/v1/wallet/report",
    ({ session, body, set }) => {
      if (!session.onboardingComplete) {
        set.status = 403;
        return {
          error: {
            code: "ONBOARDING_REQUIRED",
            message: "Finish onboarding before linking a wallet to this session.",
          },
        };
      }
      if (body.address === null || body.address === "") {
        session.walletAddress = null;
        session.walletChainId = null;
        session.walletUpdatedAt = new Date().toISOString();
        return {
          ok: true as const,
          status: "disconnected" as const,
        };
      }
      if (!isHexAddress(body.address)) {
        set.status = 400;
        return {
          error: {
            code: "INVALID_ADDRESS",
            message: "Wallet address must be a 0x-prefixed 40-character hex string.",
          },
        };
      }
      session.walletAddress = normalizeAddress(body.address);
      session.walletChainId = body.chainId;
      session.walletUpdatedAt = new Date().toISOString();
      const status = walletDerivedStatus(session);
      if (status === "wrong_network") {
        const hint =
          body.chainId != null
            ? (SUPPORTED_CHAINS[body.chainId]?.userHint ??
              "Switch to Ethereum Mainnet or Sepolia in your wallet.")
            : "Switch to Ethereum Mainnet or Sepolia in your wallet.";
        return {
          ok: true as const,
          status: "wrong_network" as const,
          userMessage: hint,
          nextStep: "Open your wallet and change the active network, then reconnect.",
        };
      }
      return {
        ok: true as const,
        status: "connected" as const,
        address: session.walletAddress,
        chainId: session.walletChainId,
      };
    },
    { body: WalletReportBody },
  )
  .get("/v1/wallet/status", ({ session, set }) => {
    if (!session.onboardingComplete) {
      set.status = 403;
      return {
        error: {
          code: "ONBOARDING_REQUIRED",
          message: "Finish onboarding to load wallet status for this session.",
        },
      };
    }
    const status = walletDerivedStatus(session);
    if (status === "wrong_network") {
      const cid = session.walletChainId;
      const hint =
        cid != null
          ? (SUPPORTED_CHAINS[cid]?.userHint ??
            "This network is not supported. Switch to Mainnet or Sepolia.")
          : "Select a supported network in your wallet.";
      return {
        status: "wrong_network" as const,
        address: session.walletAddress,
        chainId: session.walletChainId,
        userMessage: hint,
        nextStep: "Reconnect after switching networks.",
      };
    }
    if (status === "disconnected") {
      return {
        status: "disconnected" as const,
        userMessage: "Connect a wallet when you are ready to use on-chain features.",
      };
    }
    return {
      status: "connected" as const,
      address: session.walletAddress,
      chainId: session.walletChainId,
      updatedAt: session.walletUpdatedAt,
      walletVerified: Boolean(session.walletVerifiedAt),
      verifiedAddress: session.walletVerifiedAddress,
      verifiedAt: session.walletVerifiedAt,
    };
  })
  .get("/v1/wallet/link/nonce", async ({ request, session, set }) => {
    if (!session.onboardingComplete) {
      set.status = 403;
      return {
        error: {
          code: "ONBOARDING_REQUIRED",
          message: "Finish onboarding before linking a verified wallet to your identity.",
        },
      };
    }
    const who = await kratosWhoami(request.headers.get("cookie"));
    if (!who.ok) {
      set.status = 502;
      return {
        error: { code: "KRATOS_UNREACHABLE", message: KRATOS_UNREACHABLE_CLIENT_MESSAGE },
      };
    }
    if (who.status !== 200) {
      set.status = 401;
      return {
        error: {
          code: "NEEDS_KRATOS_SESSION",
          message: "Sign in via Kratos before requesting a wallet link nonce.",
        },
      };
    }
    const kid = identityIdFromWhoami(who.json);
    if (!kid) {
      set.status = 401;
      return {
        error: {
          code: "IDENTITY_MISSING",
          message: "Kratos session did not include an identity id.",
        },
      };
    }
    session.kratosIdentityId = kid;
    const nonce = uuid();
    const issuedAt = new Date().toISOString();
    const expiresAt = new Date(Date.now() + WALLET_LINK_NONCE_TTL_MS).toISOString();
    session.walletLinkNonce = nonce;
    session.walletLinkIssuedAt = issuedAt;
    session.walletLinkNonceExpiresAt = expiresAt;
    const message = buildWalletLinkMessage({ identityId: kid, nonce, issuedAt });
    return {
      nonce,
      issuedAt,
      expiresAt,
      kratosIdentityId: kid,
      message,
    };
  })
  .post(
    "/v1/wallet/link/verify",
    async ({ request, session, body, set }) => {
      if (!session.onboardingComplete) {
        set.status = 403;
        return {
          error: {
            code: "ONBOARDING_REQUIRED",
            message: "Finish onboarding before verifying a wallet link.",
          },
        };
      }
      const who = await kratosWhoami(request.headers.get("cookie"));
      if (!who.ok) {
        set.status = 502;
        return {
          error: { code: "KRATOS_UNREACHABLE", message: KRATOS_UNREACHABLE_CLIENT_MESSAGE },
        };
      }
      if (who.status !== 200) {
        set.status = 401;
        return {
          error: {
            code: "NEEDS_KRATOS_SESSION",
            message: "Sign in via Kratos before completing wallet verification.",
          },
        };
      }
      const kid = identityIdFromWhoami(who.json);
      if (!kid) {
        set.status = 401;
        return {
          error: {
            code: "IDENTITY_MISSING",
            message: "Kratos session did not include an identity id.",
          },
        };
      }
      session.kratosIdentityId = kid;
      if (
        !session.walletLinkNonce ||
        !session.walletLinkIssuedAt ||
        !session.walletLinkNonceExpiresAt
      ) {
        set.status = 400;
        return {
          error: {
            code: "NO_NONCE",
            message: "Request a nonce from GET /v1/wallet/link/nonce first.",
          },
        };
      }
      if (Date.now() > new Date(session.walletLinkNonceExpiresAt).getTime()) {
        set.status = 400;
        return {
          error: { code: "NONCE_EXPIRED", message: "Nonce expired. Request a new one." },
        };
      }
      const expected = buildWalletLinkMessage({
        identityId: kid,
        nonce: session.walletLinkNonce,
        issuedAt: session.walletLinkIssuedAt,
      });
      if (body.message !== expected) {
        set.status = 400;
        return {
          error: {
            code: "MESSAGE_MISMATCH",
            message: "Signed message does not match the issued nonce payload.",
          },
        };
      }
      if (!isHexAddress(body.address)) {
        set.status = 400;
        return {
          error: {
            code: "INVALID_ADDRESS",
            message: "Wallet address must be a 0x-prefixed 40-character hex string.",
          },
        };
      }
      const okSig = await verifyEip191PersonalSign({
        address: body.address,
        message: body.message,
        signature: body.signature,
      });
      if (!okSig) {
        set.status = 400;
        return {
          error: {
            code: "BAD_SIGNATURE",
            message: "Signature did not recover to the provided address.",
          },
        };
      }
      const normalized = normalizeAddress(body.address);
      const now = new Date().toISOString();
      session.walletVerifiedAt = now;
      session.walletVerifiedAddress = normalized;
      session.walletAddress = normalized;
      session.walletUpdatedAt = now;
      session.walletLinkNonce = null;
      session.walletLinkIssuedAt = null;
      session.walletLinkNonceExpiresAt = null;
      const traitSync = await syncVerifiedWalletTraitsToKratos({
        identityId: kid,
        walletAddress: normalized,
        walletVerifiedAt: now,
      });
      return {
        ok: true as const,
        kratosIdentityId: kid,
        address: normalized,
        verifiedAt: now,
        kratosTraitSync:
          traitSync.ok && traitSync.mode === "synced"
            ? ("synced" as const)
            : traitSync.ok && traitSync.mode === "skipped_no_admin"
              ? ("skipped_no_admin" as const)
              : ("failed" as const),
        ...(traitSync.ok ? {} : { kratosTraitSyncStatus: traitSync.status }),
        hint:
          traitSync.ok && traitSync.mode === "synced"
            ? "Wallet traits written to Kratos identity via Admin API."
            : "Set KRATOS_ADMIN_URL + KRATOS_ADMIN_API_TOKEN to sync wallet_address / wallet_verified_at on verify.",
      };
    },
    { body: WalletLinkVerifyBody },
  );
}

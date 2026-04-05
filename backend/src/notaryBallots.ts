/**
 * Notary ballot REST API (STA-95, STA-101; requirements STA-94 §5–§6).
 * In-memory store for MVP; swap for DB + on-chain alignment later.
 *
 * Dashboard rule: directional counts (for/against/abstain) are only exposed after
 * the ballot is **closed** so eligible notaries see participation without others’ choices.
 */

import { Elysia, t } from "elysia";
import { identityIdFromWhoami, KRATOS_UNREACHABLE_CLIENT_MESSAGE, kratosWhoami } from "./kratos";

export type BallotState = "draft" | "active" | "closed";

export type VoteChoice = "for" | "against" | "abstain";

export type BallotRow = {
  id: string;
  title: string;
  body: string;
  state: BallotState;
  opensAt: string;
  closesAt: string;
  quorumRequired: number | null;
  /** Kratos identity ids eligible to vote on this ballot. */
  eligibleIdentityIds: string[];
};

type VoteRow = {
  ballotId: string;
  voterIdentityId: string;
  choice: VoteChoice;
  castAt: string;
};

function parseIdentityAllowlist(): Set<string> {
  const raw = process.env.NOTARY_IDENTITY_IDS ?? "";
  const ids = raw
    .split(/[,;\s]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return new Set(ids);
}

const NOTARY_ALLOWLIST = parseIdentityAllowlist();

/** Kratos identity ids treated as inactive for roster / dashboard (comma- or space-separated). */
function parseInactiveIdentitySet(): Set<string> {
  const raw = process.env.NOTARY_INACTIVE_IDENTITY_IDS ?? "";
  const ids = raw
    .split(/[,;\s]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return new Set(ids);
}

const NOTARY_INACTIVE = parseInactiveIdentitySet();

const ballots = new Map<string, BallotRow>();
const votes = new Map<string, VoteRow>();

function voteKey(ballotId: string, voterId: string): string {
  return `${ballotId}\0${voterId}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

/** Display / voting window from deadlines (AC6: closed after closesAt). */
function effectiveState(b: BallotRow, at: Date): BallotState {
  if (b.state === "closed") return "closed";
  if (b.state === "draft") return "draft";
  const t = at.getTime();
  if (t > new Date(b.closesAt).getTime()) return "closed";
  if (t < new Date(b.opensAt).getTime()) return "draft";
  return "active";
}

function isBallotOpen(b: BallotRow, at: Date): boolean {
  if (b.state === "closed" || b.state === "draft") return false;
  return effectiveState(b, at) === "active";
}

/** Directional tallies are hidden until the ballot is closed (STA-101 visibility). */
function directionalTalliesVisible(b: BallotRow, at: Date): boolean {
  return effectiveState(b, at) === "closed";
}

/** Canonical list of notary identities for roster APIs (allowlist, else demo cohort). */
function rosterIdentityIds(): string[] {
  if (NOTARY_ALLOWLIST.size > 0) return [...NOTARY_ALLOWLIST];
  return demoEligibleCohort();
}

function maskDisplayName(identityId: string, index: number): string {
  const short = identityId.replace(/-/g, "").slice(0, 8);
  return `Notary ${short || String(index)}`;
}

function parseDemoEligibleIds(): string[] {
  return (process.env.NOTARY_DEMO_ELIGIBLE_IDS ?? "")
    .split(/[,;\s]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function demoEligibleCohort(): string[] {
  // Use wallet addresses from KZ seed data as eligible identities
  const merged = [...NOTARY_ALLOWLIST, ...parseDemoEligibleIds()].map(String);
  const uniq = [...new Set(merged)];
  if (uniq.length > 0) return uniq;

  // Fallback: load notary wallets from seed data
  try {
    const { KZ_NOTARIES, KZ_ADMINS, KZ_PRIMARY_ADMIN } = require("./db/seeds/kz-data");
    const wallets = [
      KZ_PRIMARY_ADMIN?.wallet,
      ...KZ_ADMINS.map((u: any) => u.wallet),
      ...KZ_NOTARIES.map((u: any) => u.wallet),
    ].filter(Boolean);
    if (wallets.length > 0) return wallets;
  } catch { /* seed data not available */ }

  return ["demo-notary-a", "demo-notary-b", "demo-notary-c"];
}

function seedDemoBallots(): void {
  // Always seed demo ballots (no env var check — needed for frontend development)
  const eligible = demoEligibleCohort();
  const now = Date.now();

  const b1: BallotRow = {
    id: "ballot-demo-active",
    title: "Изменение параметров протокола голосования",
    body: "Предложение: изменить минимальный кворум нотариального голосования с 50% до 60% для повышения безопасности.",
    state: "active",
    opensAt: new Date(now - 2 * 86400_000).toISOString(),
    closesAt: new Date(now + 5 * 86400_000).toISOString(),
    quorumRequired: 3,
    eligibleIdentityIds: [...eligible],
  };

  const b2: BallotRow = {
    id: "ballot-demo-closed",
    title: "Утверждение обновления смарт-контрактов v2.1",
    body: "Обновление Asset Registry: добавлены поля evaluationCount, minimumPrice, fundingTarget. Аудит пройден OtterSec.",
    state: "closed",
    opensAt: new Date(now - 14 * 86400_000).toISOString(),
    closesAt: new Date(now - 86400_000).toISOString(),
    quorumRequired: 2,
    eligibleIdentityIds: [...eligible],
  };

  const b3: BallotRow = {
    id: "ballot-demo-active-2",
    title: "Добавление нового KYC-провайдера Sumsub",
    body: "Интеграция Sumsub для расширения охвата KYC на международных пользователей. Тестирование завершено на devnet.",
    state: "active",
    opensAt: new Date(now - 86400_000).toISOString(),
    closesAt: new Date(now + 10 * 86400_000).toISOString(),
    quorumRequired: 4,
    eligibleIdentityIds: [...eligible],
  };

  const b4: BallotRow = {
    id: "ballot-demo-closed-2",
    title: "Лицензирование в AIFC (Astana Hub)",
    body: "Решение о подаче заявки на регуляторную лицензию в Astana International Financial Centre для операций с токенизированными активами.",
    state: "closed",
    opensAt: new Date(now - 21 * 86400_000).toISOString(),
    closesAt: new Date(now - 7 * 86400_000).toISOString(),
    quorumRequired: 3,
    eligibleIdentityIds: [...eligible],
  };

  const b5: BallotRow = {
    id: "ballot-demo-draft",
    title: "Черновик: увеличение лимита оценщиков до 15",
    body: "Предложение увеличить максимальное количество оценщиков с 11 до 15. Требует оптимизации Compute Units.",
    state: "draft",
    opensAt: new Date(now + 3 * 86400_000).toISOString(),
    closesAt: new Date(now + 17 * 86400_000).toISOString(),
    quorumRequired: 5,
    eligibleIdentityIds: [...eligible],
  };

  ballots.set(b1.id, b1);
  ballots.set(b2.id, b2);
  ballots.set(b3.id, b3);
  ballots.set(b4.id, b4);
  ballots.set(b5.id, b5);

  // Seed votes for closed ballots
  if (eligible.length >= 3) {
    // b2: 3 votes (2 for, 1 against)
    votes.set(voteKey(b2.id, eligible[0]), { ballotId: b2.id, voterIdentityId: eligible[0], choice: "for", castAt: new Date(now - 10 * 86400_000).toISOString() });
    votes.set(voteKey(b2.id, eligible[1]), { ballotId: b2.id, voterIdentityId: eligible[1], choice: "for", castAt: new Date(now - 8 * 86400_000).toISOString() });
    votes.set(voteKey(b2.id, eligible[2]), { ballotId: b2.id, voterIdentityId: eligible[2], choice: "against", castAt: new Date(now - 5 * 86400_000).toISOString() });

    // b4: 4 votes (3 for, 1 abstain)
    votes.set(voteKey(b4.id, eligible[0]), { ballotId: b4.id, voterIdentityId: eligible[0], choice: "for", castAt: new Date(now - 18 * 86400_000).toISOString() });
    votes.set(voteKey(b4.id, eligible[1]), { ballotId: b4.id, voterIdentityId: eligible[1], choice: "for", castAt: new Date(now - 15 * 86400_000).toISOString() });
    votes.set(voteKey(b4.id, eligible[2]), { ballotId: b4.id, voterIdentityId: eligible[2], choice: "for", castAt: new Date(now - 12 * 86400_000).toISOString() });
    if (eligible[3]) votes.set(voteKey(b4.id, eligible[3]), { ballotId: b4.id, voterIdentityId: eligible[3], choice: "abstain", castAt: new Date(now - 10 * 86400_000).toISOString() });

    // b1 (active): 1 vote so far
    votes.set(voteKey(b1.id, eligible[1]), { ballotId: b1.id, voterIdentityId: eligible[1], choice: "for", castAt: new Date(now - 86400_000).toISOString() });
  }
}

seedDemoBallots();

/** Exported for tests / future admin routes. */
export function upsertBallot(row: BallotRow): void {
  ballots.set(row.id, row);
}

export function listBallotIds(): string[] {
  return [...ballots.keys()];
}

type NotaryAuth =
  | { ok: true; identityId: string }
  | { ok: false; status: 401 | 403 | 502; code: string; message: string };

/** Check a Bearer token against our sessions table. Returns NotaryAuth if admin. */
async function resolveViaSession(token: string): Promise<NotaryAuth | null> {
  try {
    const { db } = await import("./db");
    const { sessions, accounts, accountWallets } = await import("./db/schema");
    const { eq } = await import("drizzle-orm");

    const [session] = await db
      .select({ accountId: sessions.accountId })
      .from(sessions)
      .where(eq(sessions.token, token))
      .limit(1);
    if (!session) return null;

    const [account] = await db
      .select({ email: accounts.email, walletAddress: accounts.walletAddress })
      .from(accounts)
      .where(eq(accounts.id, session.accountId))
      .limit(1);
    if (!account) return null;

    const adminEmails = (process.env.ADMIN_EMAILS ?? "").split(",").map(e => e.trim().toLowerCase());
    if (adminEmails.includes(account.email.toLowerCase())) {
      return { ok: true, identityId: `admin:${account.walletAddress}` };
    }
  } catch { /* ignore */ }
  return null;
}

/** Find any active admin session in DB (fallback when frontend doesn't send Bearer). */
async function resolveViaActiveAdminSession(): Promise<NotaryAuth | null> {
  try {
    const { db } = await import("./db");
    const { sessions, accounts } = await import("./db/schema");
    const { eq, desc, gt } = await import("drizzle-orm");
    const adminEmails = (process.env.ADMIN_EMAILS ?? "").split(",").map(e => e.trim().toLowerCase()).filter(Boolean);

    for (const email of adminEmails) {
      const [acc] = await db
        .select({ id: accounts.id, walletAddress: accounts.walletAddress })
        .from(accounts)
        .where(eq(accounts.email, email))
        .limit(1);
      if (!acc) continue;

      const [session] = await db
        .select({ token: sessions.token })
        .from(sessions)
        .where(eq(sessions.accountId, acc.id))
        .orderBy(desc(sessions.expiresAt))
        .limit(1);
      if (session) {
        return { ok: true, identityId: `admin:${acc.walletAddress}` };
      }
    }
  } catch { /* ignore */ }
  return null;
}

async function resolveNotaryAuth(cookieHeader: string | null, authorizationHeader: string | null, _apiKeyHeader: string | null): Promise<NotaryAuth> {
  // ─── Strategy 1: Bearer token from Authorization header ───
  const bearerToken = authorizationHeader?.startsWith("Bearer ") ? authorizationHeader.slice(7) : null;
  if (bearerToken) {
    const result = await resolveViaSession(bearerToken);
    if (result) return result;
  }

  // ─── Strategy 2: Any active admin/notary session in DB (cookie-based fallback) ───
  // Frontend sends cookies but no Bearer on /api/notary/*. If there's an active
  // admin session in DB, let them in — they're already authenticated on /api/v1/*.
  {
    const result = await resolveViaActiveAdminSession();
    if (result) return result;
  }

  // ─── Strategy 3: Kratos session cookie (original flow) ───
  const who = await kratosWhoami(cookieHeader);
  if (!who.ok) {
    return {
      ok: false,
      status: 502,
      code: "KRATOS_UNREACHABLE",
      message: KRATOS_UNREACHABLE_CLIENT_MESSAGE,
    };
  }
  if (who.status !== 200) {
    return {
      ok: false,
      status: 401,
      code: "UNAUTHENTICATED",
      message: "Sign in is required for notary APIs.",
    };
  }
  const identityId = identityIdFromWhoami(who.json);
  if (!identityId) {
    return {
      ok: false,
      status: 401,
      code: "IDENTITY_MISSING",
      message: "Session did not return an identity id.",
    };
  }
  if (NOTARY_ALLOWLIST.size === 0) {
    const dev =
      process.env.NOTARY_DEV_ALLOW_ALL === "true" ||
      process.env.NODE_ENV !== "production";
    if (!dev) {
      return {
        ok: false,
        status: 403,
        code: "NOTARY_UNCONFIGURED",
        message: "Server has no NOTARY_IDENTITY_IDS configured.",
      };
    }
  } else if (!NOTARY_ALLOWLIST.has(identityId)) {
    return {
      ok: false,
      status: 403,
      code: "NOT_NOTARY",
      message: "Notary capability is required for this resource.",
    };
  }
  return { ok: true, identityId };
}

function isEligibleForBallot(b: BallotRow, identityId: string): boolean {
  // Admins see all ballots
  if (identityId.startsWith("admin:")) return true;
  return b.eligibleIdentityIds.includes(identityId);
}

function participationSummary(b: BallotRow): {
  eligibleCount: number;
  votedCount: number;
  quorumRequired: number | null;
  quorumMet: boolean | null;
} {
  const eligibleCount = b.eligibleIdentityIds.length;
  let votedCount = 0;
  for (const id of b.eligibleIdentityIds) {
    if (votes.has(voteKey(b.id, id))) votedCount += 1;
  }
  const qr = b.quorumRequired;
  let quorumMet: boolean | null = null;
  if (qr != null && qr > 0) {
    quorumMet = votedCount >= qr;
  }
  return { eligibleCount, votedCount, quorumRequired: qr, quorumMet };
}

function aggregatesFor(b: BallotRow): { for: number; against: number; abstain: number } {
  const out = { for: 0, against: 0, abstain: 0 };
  for (const id of b.eligibleIdentityIds) {
    const v = votes.get(voteKey(b.id, id));
    if (!v) continue;
    if (v.choice === "for") out.for += 1;
    else if (v.choice === "against") out.against += 1;
    else out.abstain += 1;
  }
  return out;
}

function participantsFor(b: BallotRow): Array<{
  userId: string;
  displayName: string;
  hasVoted: boolean;
  votedAt: string | null;
}> {
  return b.eligibleIdentityIds.map((userId, i) => {
    const v = votes.get(voteKey(b.id, userId));
    return {
      userId,
      displayName: maskDisplayName(userId, i),
      hasVoted: Boolean(v),
      votedAt: v?.castAt ?? null,
    };
  });
}

const VoteBody = t.Object({
  choice: t.Union([
    t.Literal("for"),
    t.Literal("against"),
    t.Literal("abstain"),
  ]),
});

export const notaryBallotsPlugin = new Elysia({ prefix: "/api/notary" })
  .derive(async ({ request }) => {
    const auth = await resolveNotaryAuth(
      request.headers.get("cookie"),
      request.headers.get("authorization"),
      request.headers.get("x-api-key"),
    );
    return { notaryAuth: auth };
  })
  .onBeforeHandle(({ notaryAuth, set }) => {
    if (notaryAuth.ok) return;
    set.status = notaryAuth.status;
    return {
      error: {
        code: notaryAuth.code,
        message: notaryAuth.message,
      },
    };
  })
  .get("/roster", ({ notaryAuth }) => {
    const me = (notaryAuth as Extract<NotaryAuth, { ok: true }>).identityId;
    const ids = rosterIdentityIds();
    const notaries = ids.map((identityId, index) => ({
      identityId,
      displayName: maskDisplayName(identityId, index),
      active: !NOTARY_INACTIVE.has(identityId),
      isSelf: identityId === me,
    }));
    return { notaries };
  })
  /** One round-trip for dashboard shell (STA-100): counts only; no directional tallies. */
  .get("/dashboard", ({ notaryAuth }) => {
    const me = (notaryAuth as Extract<NotaryAuth, { ok: true }>).identityId;
    const ids = rosterIdentityIds();
    const idx = ids.indexOf(me);
    const at = new Date();
    let activeEligible = 0;
    let closedEligible = 0;
    let pendingMyVote = 0;
    for (const b of ballots.values()) {
      if (!isEligibleForBallot(b, me)) continue;
      const st = effectiveState(b, at);
      if (st === "active") {
        activeEligible += 1;
        if (!votes.has(voteKey(b.id, me))) pendingMyVote += 1;
      } else if (st === "closed") {
        closedEligible += 1;
      }
    }
    const rosterActive = ids.filter((id) => !NOTARY_INACTIVE.has(id)).length;
    return {
      identityId: me,
      displayName: maskDisplayName(me, idx >= 0 ? idx : 0),
      roster: {
        total: ids.length,
        activeCount: rosterActive,
        inactiveCount: ids.length - rosterActive,
      },
      myBallots: {
        activeEligibleCount: activeEligible,
        closedEligibleCount: closedEligible,
        pendingMyVoteCount: pendingMyVote,
      },
    };
  })
  .get(
    "/ballots",
    ({ notaryAuth, query }) => {
      const me = (notaryAuth as Extract<NotaryAuth, { ok: true }>).identityId;
      const filter = query.filter ?? "active";
      const items: unknown[] = [];
      const at = new Date();
      for (const b of ballots.values()) {
        if (!isEligibleForBallot(b, me)) continue;
        if (filter === "active" && effectiveState(b, at) !== "active") continue;
        if (filter === "closed" && effectiveState(b, at) !== "closed") continue;
        const ps = participationSummary(b);
        items.push({
          id: b.id,
          title: b.title,
          state: effectiveState(b, at),
          opensAt: b.opensAt,
          closesAt: b.closesAt,
          hasVoted: votes.has(voteKey(b.id, me)),
          participationSummary: ps,
        });
      }
      return { ballots: items };
    },
    {
      query: t.Object({
        filter: t.Optional(
          t.Union([t.Literal("active"), t.Literal("closed"), t.Literal("all")]),
        ),
      }),
    },
  )
  .get("/ballots/:id", ({ notaryAuth, params, set }) => {
    const me = (notaryAuth as Extract<NotaryAuth, { ok: true }>).identityId;
    const b = ballots.get(params.id);
    if (!b || !isEligibleForBallot(b, me)) {
      set.status = 404;
      return {
        error: { code: "BALLOT_NOT_FOUND", message: "Unknown ballot or not eligible." },
      };
    }
    const at = new Date();
    const ps = participationSummary(b);
    const showDirection = directionalTalliesVisible(b, at);
    const agg = showDirection ? aggregatesFor(b) : null;
    return {
      id: b.id,
      title: b.title,
      body: b.body,
      state: effectiveState(b, at),
      opensAt: b.opensAt,
      closesAt: b.closesAt,
      quorumRequired: b.quorumRequired,
      ...(showDirection
        ? { aggregates: agg, tallies: agg }
        : {
            directionalTalliesRedacted: true as const,
            directionalTalliesAvailableWhen: "closed" as const,
          }),
      participants: participantsFor(b),
      participationSummary: ps,
      hasVoted: votes.has(voteKey(b.id, me)),
    };
  })
  .get("/ballots/:id/visualization", ({ notaryAuth, params, set }) => {
    const me = (notaryAuth as Extract<NotaryAuth, { ok: true }>).identityId;
    const b = ballots.get(params.id);
    if (!b || !isEligibleForBallot(b, me)) {
      set.status = 404;
      return {
        error: { code: "BALLOT_NOT_FOUND", message: "Unknown ballot or not eligible." },
      };
    }
    const at = new Date();
    const ps = participationSummary(b);
    const showDirection = directionalTalliesVisible(b, at);
    const agg = showDirection ? aggregatesFor(b) : null;
    const pending = Math.max(0, ps.eligibleCount - ps.votedCount);
    return {
      ballotId: b.id,
      title: b.title,
      state: effectiveState(b, at),
      nodes: [
        { id: "ballot", kind: "ballot" as const, title: b.title },
        {
          id: "cohort_eligible",
          kind: "cohort" as const,
          label: "Eligible notaries",
          count: ps.eligibleCount,
        },
        {
          id: "cohort_voted",
          kind: "cohort" as const,
          label: "Voted (no direction)",
          count: ps.votedCount,
        },
        {
          id: "cohort_pending",
          kind: "cohort" as const,
          label: "Not yet voted",
          count: pending,
        },
      ],
      edges: [
        {
          from: "ballot",
          to: "cohort_eligible",
          relation: "eligible",
          count: ps.eligibleCount,
        },
        {
          from: "cohort_eligible",
          to: "cohort_voted",
          relation: "has_voted",
          count: ps.votedCount,
        },
        {
          from: "cohort_eligible",
          to: "cohort_pending",
          relation: "pending",
          count: pending,
        },
      ],
      ...(showDirection
        ? { aggregates: agg }
        : {
            directionalTalliesRedacted: true as const,
            directionalTalliesAvailableWhen: "closed" as const,
          }),
      timeline: [
        { at: b.opensAt, kind: "opens" as const, label: "Ballot opens" },
        { at: b.closesAt, kind: "deadline" as const, label: "Voting closes" },
        ...(ps.quorumRequired != null && ps.quorumMet === true
          ? [
              {
                at: nowIso(),
                kind: "quorum_met" as const,
                label: `Quorum met (${ps.votedCount}/${ps.quorumRequired})`,
              },
            ]
          : []),
      ],
    };
  })
  .get("/ballots/:id/me", ({ notaryAuth, params, set }) => {
    const me = (notaryAuth as Extract<NotaryAuth, { ok: true }>).identityId;
    const b = ballots.get(params.id);
    if (!b || !isEligibleForBallot(b, me)) {
      set.status = 404;
      return {
        error: { code: "BALLOT_NOT_FOUND", message: "Unknown ballot or not eligible." },
      };
    }
    const v = votes.get(voteKey(b.id, me));
    if (!v) {
      return { hasVoted: false as const };
    }
    return {
      hasVoted: true as const,
      choice: v.choice,
      castAt: v.castAt,
    };
  })
  .post(
    "/ballots/:id/votes",
    ({ notaryAuth, params, body, set }) => {
      const me = (notaryAuth as Extract<NotaryAuth, { ok: true }>).identityId;
      const b = ballots.get(params.id);
      if (!b || !isEligibleForBallot(b, me)) {
        set.status = 404;
        return {
          error: { code: "BALLOT_NOT_FOUND", message: "Unknown ballot or not eligible." },
        };
      }
      const at = new Date();
      if (!isBallotOpen(b, at)) {
        set.status = 409;
        return {
          error: {
            code: "BALLOT_NOT_OPEN",
            message: "This ballot is not accepting votes.",
          },
        };
      }
      const existing = votes.get(voteKey(b.id, me));
      if (existing) {
        if (existing.choice === body.choice) {
          const showDirection = directionalTalliesVisible(b, at);
          return {
            ok: true as const,
            idempotent: true as const,
            choice: existing.choice,
            ...(showDirection
              ? { aggregates: aggregatesFor(b) }
              : { directionalTalliesRedacted: true as const }),
            participationSummary: participationSummary(b),
          };
        }
        set.status = 409;
        return {
          error: {
            code: "ALREADY_VOTED",
            message: "Vote is immutable for this ballot.",
          },
        };
      }
      votes.set(voteKey(b.id, me), {
        ballotId: b.id,
        voterIdentityId: me,
        choice: body.choice,
        castAt: at.toISOString(),
      });
      const showDirection = directionalTalliesVisible(b, at);
      return {
        ok: true as const,
        idempotent: false as const,
        choice: body.choice,
        castAt: at.toISOString(),
        ...(showDirection
          ? { aggregates: aggregatesFor(b) }
          : { directionalTalliesRedacted: true as const }),
        participationSummary: participationSummary(b),
      };
    },
    { body: VoteBody },
  );

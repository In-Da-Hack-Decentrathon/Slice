/**
 * Solana devnet chain reads for `decentralized_notary` (STA-117).
 * Defaults: cluster devnet + public devnet RPC unless overridden via env.
 */

import { Connection, PublicKey } from "@solana/web3.js";
import { Elysia } from "elysia";

const DEFAULT_DEVNET_RPC = "https://api.devnet.solana.com";

export type ParsedGlobalState = {
  totalActiveNotaries: number;
  emergencyMode: boolean;
  adminDaoPubkey: string;
  nextNotaryId: number;
  bump: number;
};

/** 8-byte Anchor account discriminator + `GlobalState` Borsh layout (InitSpace). */
const GLOBAL_STATE_DATA_MIN = 8 + 4 + 1 + 32 + 4 + 1;

export function defaultRpcUrlForCluster(cluster: string): string | null {
  const c = cluster.toLowerCase().trim();
  if (c === "devnet") return DEFAULT_DEVNET_RPC;
  if (c === "mainnet-beta" || c === "mainnet")
    return "https://api.mainnet-beta.solana.com";
  if (c === "testnet") return "https://api.testnet.solana.com";
  if (c === "localnet") return "http://127.0.0.1:8899";
  return null;
}

export function loadSolanaCluster(): string {
  return (process.env.SOLANA_CLUSTER ?? "devnet").toLowerCase().trim();
}

export function resolveSolanaRpcUrl(): { ok: true; cluster: string; rpcUrl: string } | { ok: false; error: string } {
  const cluster = loadSolanaCluster();
  const explicit = process.env.SOLANA_RPC_URL?.trim();
  const rpcUrl = explicit || defaultRpcUrlForCluster(cluster);
  if (!rpcUrl) {
    return {
      ok: false,
      error: `SOLANA_RPC_URL is required for cluster "${cluster}"`,
    };
  }
  return { ok: true, cluster, rpcUrl };
}

export function redactRpcUrl(url: string): string {
  try {
    const u = new URL(url);
    if (u.password) u.password = "***";
    for (const k of ["api-key", "api_key", "key", "token", "secret"]) {
      if (u.searchParams.has(k)) u.searchParams.set(k, "***");
    }
    return u.toString();
  } catch {
    return "<invalid-url>";
  }
}

export function loadNotaryProgramId():
  | { ok: true; programId: PublicKey }
  | { ok: false; error: string } {
  const raw = process.env.NOTARY_PROGRAM_ID?.trim();
  if (!raw) {
    return {
      ok: false,
      error:
        "NOTARY_PROGRAM_ID is not set (required to read on-chain notary state).",
    };
  }
  try {
    return { ok: true, programId: new PublicKey(raw) };
  } catch {
    return { ok: false, error: "NOTARY_PROGRAM_ID is not a valid Solana public key." };
  }
}

export function globalStatePda(programId: PublicKey): PublicKey {
  const [pda] = PublicKey.findProgramAddressSync(
    [Buffer.from("global_state")],
    programId,
  );
  return pda;
}

/** Parse Anchor `GlobalState` account data (after 8-byte discriminator). */
export function parseGlobalStateData(data: Buffer): ParsedGlobalState | null {
  if (data.length < GLOBAL_STATE_DATA_MIN) return null;
  const body = data.subarray(8);
  let o = 0;
  const totalActiveNotaries = body.readUInt32LE(o);
  o += 4;
  const emergencyMode = body.readUInt8(o) !== 0;
  o += 1;
  const adminDaoPubkey = new PublicKey(body.subarray(o, o + 32)).toBase58();
  o += 32;
  const nextNotaryId = body.readUInt32LE(o);
  o += 4;
  const bump = body.readUInt8(o);
  return {
    totalActiveNotaries,
    emergencyMode,
    adminDaoPubkey,
    nextNotaryId,
    bump,
  };
}

export function solanaNotaryPlugin() {
  return new Elysia({ prefix: "/v1/solana" })
    .get("/health", async ({ set }) => {
      const rpc = resolveSolanaRpcUrl();
      if (!rpc.ok) {
        set.status = 503;
        return { error: { code: "SOLANA_MISCONFIGURED", message: rpc.error } };
      }
      try {
        const conn = new Connection(rpc.rpcUrl, "confirmed");
        const [version, slot] = await Promise.all([
          conn.getVersion(),
          conn.getSlot("confirmed"),
        ]);
        return {
          ok: true as const,
          cluster: rpc.cluster,
          rpcUrl: redactRpcUrl(rpc.rpcUrl),
          version,
          slot,
        };
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        set.status = 502;
        return {
          error: {
            code: "SOLANA_RPC_ERROR",
            message: msg,
          },
        };
      }
    })
    .get("/notary/global", async ({ set }) => {
      const rpc = resolveSolanaRpcUrl();
      if (!rpc.ok) {
        set.status = 503;
        return { error: { code: "SOLANA_MISCONFIGURED", message: rpc.error } };
      }
      const prog = loadNotaryProgramId();
      if (!prog.ok) {
        set.status = 503;
        return { error: { code: "NOTARY_PROGRAM_UNSET", message: prog.error } };
      }
      const globalPda = globalStatePda(prog.programId);
      try {
        const conn = new Connection(rpc.rpcUrl, "confirmed");
        const info = await conn.getAccountInfo(globalPda, "confirmed");
        if (!info) {
          return {
            ok: true as const,
            cluster: rpc.cluster,
            rpcUrl: redactRpcUrl(rpc.rpcUrl),
            programId: prog.programId.toBase58(),
            globalPda: globalPda.toBase58(),
            initialized: false as const,
            hint:
              "No GlobalState account at the expected PDA. Deploy the program to this cluster (see Makefile `deploy-devnet`) and run `initialize_system`.",
          };
        }
        if (!info.owner.equals(prog.programId)) {
          set.status = 502;
          return {
            error: {
              code: "UNEXPECTED_ACCOUNT_OWNER",
              message: "Global PDA exists but is not owned by NOTARY_PROGRAM_ID.",
            },
          };
        }
        const parsed = parseGlobalStateData(Buffer.from(info.data));
        if (!parsed) {
          set.status = 502;
          return {
            error: {
              code: "GLOBAL_PARSE_ERROR",
              message: "Account data too small or corrupt for GlobalState layout.",
            },
          };
        }
        return {
          ok: true as const,
          cluster: rpc.cluster,
          rpcUrl: redactRpcUrl(rpc.rpcUrl),
          programId: prog.programId.toBase58(),
          globalPda: globalPda.toBase58(),
          initialized: true as const,
          globalState: parsed,
        };
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        set.status = 502;
        return {
          error: {
            code: "SOLANA_RPC_ERROR",
            message: msg,
          },
        };
      }
    });
}

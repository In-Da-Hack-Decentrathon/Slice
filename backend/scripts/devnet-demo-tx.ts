/**
 * Minimal devnet transaction demo (STA-117): self-transfer 1 lamport using
 * `SOLANA_RPC_URL` + `SOLANA_KEYPAIR_PATH` (or default Solana CLI id.json).
 *
 * Run: `npm run solana:devnet:demo-tx`
 * Does not print secret key material.
 */

import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { resolve } from "node:path";
import {
  Connection,
  Keypair,
  SystemProgram,
  Transaction,
  sendAndConfirmTransaction,
} from "@solana/web3.js";
import {
  defaultRpcUrlForCluster,
  loadSolanaCluster,
  redactRpcUrl,
} from "../src/solanaNotary.js";

function expandPath(p: string): string {
  if (p.startsWith("~/")) return resolve(homedir(), p.slice(2));
  return resolve(p);
}

function loadKeypairPath(): string {
  const raw = process.env.SOLANA_KEYPAIR_PATH?.trim();
  if (raw) return expandPath(raw);
  return expandPath("~/.config/solana/id.json");
}

async function main(): Promise<void> {
  const cluster = loadSolanaCluster();
  const rpcUrl =
    process.env.SOLANA_RPC_URL?.trim() ||
    defaultRpcUrlForCluster(cluster) ||
    "";
  if (!rpcUrl) {
    console.error("Set SOLANA_RPC_URL or SOLANA_CLUSTER=devnet (default RPC).");
    process.exit(1);
  }
  const kpPath = loadKeypairPath();
  let keypair: Keypair;
  try {
    const secret = JSON.parse(readFileSync(kpPath, "utf8")) as number[];
    keypair = Keypair.fromSecretKey(Uint8Array.from(secret));
  } catch (e) {
    console.error(
      `Could not read keypair at ${kpPath}. Set SOLANA_KEYPAIR_PATH or run solana-keygen.`,
    );
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  }

  const conn = new Connection(rpcUrl, "confirmed");
  const bal = await conn.getBalance(keypair.publicKey);
  console.log("RPC:", redactRpcUrl(rpcUrl));
  console.log("Signer:", keypair.publicKey.toBase58());
  console.log("Balance (lamports):", bal);
  if (bal < 5000) {
    console.error(
      "Need ~>5000 lamports for fees. On devnet: `solana airdrop 1 <address> --url devnet`",
    );
    process.exit(1);
  }

  const tx = new Transaction().add(
    SystemProgram.transfer({
      fromPubkey: keypair.publicKey,
      toPubkey: keypair.publicKey,
      lamports: 1,
    }),
  );
  const sig = await sendAndConfirmTransaction(conn, tx, [keypair], {
    commitment: "confirmed",
  });
  console.log("Demo tx signature:", sig);
  const explorer =
    cluster === "mainnet-beta" || cluster === "mainnet"
      ? `https://explorer.solana.com/tx/${sig}`
      : `https://explorer.solana.com/tx/${sig}?cluster=${cluster}`;
  console.log("Explorer:", explorer);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

import { Keypair } from "@solana/web3.js";
import { readFileSync } from "node:fs";
import { config } from "./index";

let oracleKeypair: Keypair | null = null;

/**
 * Load Oracle keypair from file (Solana CLI format: JSON array of u8).
 * Singleton, lazy-init. Required for ONLY_MOCK=false.
 */
export function getOracleKeypair(): Keypair {
  if (oracleKeypair) return oracleKeypair;

  const keyPath = config.oracleKeyPath.replace(/^~/, process.env.HOME ?? "~");

  try {
    const raw = readFileSync(keyPath, "utf-8");
    const secretKey = Uint8Array.from(JSON.parse(raw));
    oracleKeypair = Keypair.fromSecretKey(secretKey);
    return oracleKeypair;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    throw new Error(
      `Failed to load Oracle keypair from ${keyPath}: ${msg}. ` +
        `Set ORACLE_KEY_PATH in .env or use ONLY_MOCK=true.`,
    );
  }
}

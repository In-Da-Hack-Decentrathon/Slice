import { Keypair } from "@solana/web3.js";
import bs58 from "bs58";
import { eq } from "drizzle-orm";
import { db } from "../db";
import { accounts } from "../db/schema";

/**
 * Retrieve the custodial Keypair for a wallet address.
 * Only works for walletType="custodial" accounts that have a stored secret key.
 * Throws if account not found or not custodial.
 */
export async function getCustodialKeypair(walletAddress: string): Promise<Keypair> {
  const [row] = await db
    .select({ encryptedSecretKey: accounts.encryptedSecretKey, walletType: accounts.walletType })
    .from(accounts)
    .where(eq(accounts.walletAddress, walletAddress))
    .limit(1);

  if (!row) {
    throw new Error(`Account not found for wallet: ${walletAddress}`);
  }
  if (row.walletType !== "custodial") {
    throw new Error(`Wallet ${walletAddress} is external — backend cannot sign on its behalf`);
  }
  if (!row.encryptedSecretKey) {
    throw new Error(`No secret key stored for custodial wallet: ${walletAddress}`);
  }

  const secretKey = bs58.decode(row.encryptedSecretKey);
  return Keypair.fromSecretKey(secretKey);
}

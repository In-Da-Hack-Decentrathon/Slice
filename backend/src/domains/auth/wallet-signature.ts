import { PublicKey } from "@solana/web3.js";
import bs58 from "bs58";
import nacl from "tweetnacl";
import { ValidationError } from "../../shared/errors";

/**
 * Verifies an Ed25519 detached signature over a UTF-8 message for a Solana wallet (base58 pubkey).
 */
export function verifySolanaWalletSignature(
  walletAddress: string,
  message: string,
  signatureBase58: string,
): boolean {
  let publicKey: PublicKey;
  try {
    publicKey = new PublicKey(walletAddress);
  } catch {
    throw new ValidationError("Invalid wallet address");
  }

  let sig: Uint8Array;
  try {
    sig = bs58.decode(signatureBase58);
  } catch {
    throw new ValidationError("Invalid signature encoding (expected base58)");
  }

  if (sig.length !== nacl.sign.signatureLength) {
    throw new ValidationError("Invalid signature length");
  }

  const messageBytes = new TextEncoder().encode(message);
  return nacl.sign.detached.verify(messageBytes, sig, publicKey.toBytes());
}

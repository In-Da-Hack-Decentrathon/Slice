/**
 * Wallet ↔ Kratos identity binding via sign-a-nonce (ADR STA-82 §6).
 */
import { verifyMessage } from "viem";

export function buildWalletLinkMessage(opts: {
  identityId: string;
  nonce: string;
  issuedAt: string;
}): string {
  return [
    "Slide wallet link (ADR STA-82 §6)",
    `identity_id:${opts.identityId}`,
    `nonce:${opts.nonce}`,
    `issued_at:${opts.issuedAt}`,
  ].join("\n");
}

export async function verifyEip191PersonalSign(opts: {
  address: string;
  message: string;
  signature: string;
}): Promise<boolean> {
  if (!/^0x[a-fA-F0-9]{40}$/.test(opts.address)) return false;
  if (!/^0x[a-fA-F0-9]+$/i.test(opts.signature)) return false;
  try {
    return await verifyMessage({
      address: opts.address as `0x${string}`,
      message: opts.message,
      signature: opts.signature as `0x${string}`,
    });
  } catch {
    return false;
  }
}

import { describe, test, expect } from "bun:test";
import { Keypair } from "@solana/web3.js";
import bs58 from "bs58";
import nacl from "tweetnacl";
import { verifySolanaWalletSignature } from "./wallet-signature";
import { ValidationError } from "../../shared/errors";

describe("verifySolanaWalletSignature", () => {
  test("accepts valid detached signature", () => {
    const kp = Keypair.generate();
    const message = "Slide\nAction: wallet-login\nNonce: test";
    const msgBytes = new TextEncoder().encode(message);
    const sig = nacl.sign.detached(msgBytes, kp.secretKey);
    const sigB58 = bs58.encode(sig);
    expect(verifySolanaWalletSignature(kp.publicKey.toBase58(), message, sigB58)).toBe(true);
  });

  test("rejects wrong key", () => {
    const kp = Keypair.generate();
    const other = Keypair.generate();
    const message = "hello";
    const msgBytes = new TextEncoder().encode(message);
    const sig = nacl.sign.detached(msgBytes, kp.secretKey);
    const sigB58 = bs58.encode(sig);
    expect(verifySolanaWalletSignature(other.publicKey.toBase58(), message, sigB58)).toBe(false);
  });

  test("throws on bad wallet address", () => {
    expect(() => verifySolanaWalletSignature("not-a-pubkey", "x", "abc")).toThrow(ValidationError);
  });
});

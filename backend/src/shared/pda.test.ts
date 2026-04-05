import { describe, test, expect } from "bun:test";
import { PublicKey } from "@solana/web3.js";
import {
  getUserPDA,
  getAssetPDA,
  getAgreementPDA,
  getPublicKeyRecordPDA,
  getAssetVerificationPDA,
  getKycAttestationPDA,
  getAgreementVotePDA,
  getDiamondConfigPDA,
} from "./pda";

describe("PDA derivation", () => {
  const wallet = new PublicKey("11111111111111111111111111111111");

  test("getUserPDA returns deterministic PDA", () => {
    const [pda1] = getUserPDA(wallet);
    const [pda2] = getUserPDA(wallet);
    expect(pda1.equals(pda2)).toBe(true);
    expect(PublicKey.isOnCurve(pda1)).toBe(false);
  });

  test("getAssetPDA returns deterministic PDA", () => {
    const assetId = Buffer.alloc(32, 1);
    const [pda1] = getAssetPDA(assetId);
    const [pda2] = getAssetPDA(assetId);
    expect(pda1.equals(pda2)).toBe(true);
  });

  test("getAgreementPDA returns deterministic PDA", () => {
    const agreementId = Buffer.alloc(32, 2);
    const [pda1] = getAgreementPDA(agreementId);
    const [pda2] = getAgreementPDA(agreementId);
    expect(pda1.equals(pda2)).toBe(true);
  });

  test("getPublicKeyRecordPDA returns deterministic PDA", () => {
    const hash = Buffer.alloc(32, 3);
    const [pda1] = getPublicKeyRecordPDA(hash);
    const [pda2] = getPublicKeyRecordPDA(hash);
    expect(pda1.equals(pda2)).toBe(true);
  });

  test("getAssetVerificationPDA differs by index", () => {
    const assetId = Buffer.alloc(32, 4);
    const [pda0] = getAssetVerificationPDA(assetId, 0);
    const [pda1] = getAssetVerificationPDA(assetId, 1);
    expect(pda0.equals(pda1)).toBe(false);
  });

  test("getKycAttestationPDA returns deterministic PDA", () => {
    const [pda1] = getKycAttestationPDA(0, wallet);
    const [pda2] = getKycAttestationPDA(0, wallet);
    expect(pda1.equals(pda2)).toBe(true);
  });

  test("getKycAttestationPDA differs by provider", () => {
    const [pda0] = getKycAttestationPDA(0, wallet); // Sumsub
    const [pda1] = getKycAttestationPDA(1, wallet); // BinanceKyc
    const [pda255] = getKycAttestationPDA(255, wallet); // Mock
    expect(pda0.equals(pda1)).toBe(false);
    expect(pda0.equals(pda255)).toBe(false);
  });

  test("getAgreementVotePDA differs by voter", () => {
    const agreementId = Buffer.alloc(32, 5);
    const voter1 = wallet;
    const voter2 = PublicKey.unique();
    const [pda1] = getAgreementVotePDA(agreementId, voter1);
    const [pda2] = getAgreementVotePDA(agreementId, voter2);
    expect(pda1.equals(pda2)).toBe(false);
  });

  test("getDiamondConfigPDA returns valid PDA", () => {
    const [pda] = getDiamondConfigPDA();
    expect(PublicKey.isOnCurve(pda)).toBe(false);
  });

  test("different wallets produce different PDAs", () => {
    const wallet2 = PublicKey.unique();
    const [pda1] = getUserPDA(wallet);
    const [pda2] = getUserPDA(wallet2);
    expect(pda1.equals(pda2)).toBe(false);
  });
});

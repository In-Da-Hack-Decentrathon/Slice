/**
 * Kazakhstan devnet seed — writes test data to Solana devnet + PostgreSQL.
 * Run: bun run scripts/seed-kz-devnet.ts
 *
 * Prerequisites:
 *   - ONLY_MOCK=false in .env
 *   - ORACLE_KEY_PATH pointing to a funded devnet keypair
 *   - Programs deployed to devnet (identity, asset_registry, vault, auction)
 *   - setup-solana.ts already run (IdentityConfig + DiamondConfig initialized)
 */
import { PublicKey, LAMPORTS_PER_SOL } from "@solana/web3.js";
import { getConnection } from "../src/config/solana";
import BN from "bn.js";
import bs58 from "bs58";
import { eq } from "drizzle-orm";
import { db } from "../src/db";
import { accounts, accountWallets, usersCache, kycAttestations, verificationRequests } from "../src/db/schema";
import { getIdentityProgram, getAssetRegistryProgram, getVaultProgram, getAuctionProgram } from "../src/config/programs";
import { getOracleKeypair } from "../src/config/oracle";
import { roleToAnchorEnum } from "../src/shared/anchor-mappers";
import {
  getUserPDA,
  getUserReputationPDA,
  getIdentityConfigPDA,
  getKycAttestationPDA,
  getAssetPDA,
  getVaultPDA,
  getFractionMintPDA,
  getFundingCampaignPDA,
  getBuyoutAuctionPDA,
  SYSTEM_PROGRAM_ID,
} from "../src/shared/pda";
import { config } from "../src/config";
import { Role, KycProvider, AssetStatus } from "../src/shared/types";

const ASSOCIATED_TOKEN_PROGRAM_ID = new PublicKey("ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL");
const TOKEN_2022_PROGRAM_ID = new PublicKey("TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb");
import {
  KZ_ALL_USERS,
  KZ_ASSETS,
  KZ_VAULTS,
  KZ_CAMPAIGNS,
  KZ_BUYOUTS,
  KZ_NOTARIES,
  KZ_APPRAISERS,
} from "../src/db/seeds/kz-data";

const YEAR_SECONDS = 365 * 86400;

async function main() {
  const oracle = getOracleKeypair();
  console.log("Oracle:", oracle.publicKey.toBase58());
  console.log("Users to seed:", KZ_ALL_USERS.length);
  console.log("Assets to seed:", KZ_ASSETS.length);
  console.log();

  // ═══════════════════════════════════════════════════════════════════════════
  // Phase 0: Airdrop SOL to test user wallets (devnet only)
  // ═══════════════════════════════════════════════════════════════════════════
  console.log("=== Phase 0: Fund test wallets from Oracle ===");
  const connection = getConnection();
  const { Transaction, SystemProgram: SysProgram } = await import("@solana/web3.js");
  const KZ_REGULAR_USERS = KZ_ALL_USERS.filter((u) => u.role === Role.Regular);

  for (const user of KZ_REGULAR_USERS) {
    try {
      const balance = await connection.getBalance(user.keypair.publicKey);
      if (balance >= 0.1 * LAMPORTS_PER_SOL) {
        console.log(`  ✓ ${user.label} already funded (${(balance / LAMPORTS_PER_SOL).toFixed(4)} SOL)`);
        continue;
      }
      // Transfer 0.5 SOL from Oracle to user
      const tx = new Transaction().add(
        SysProgram.transfer({
          fromPubkey: oracle.publicKey,
          toPubkey: user.keypair.publicKey,
          lamports: 0.5 * LAMPORTS_PER_SOL,
        }),
      );
      const sig = await connection.sendTransaction(tx, [oracle]);
      await connection.confirmTransaction(sig, "confirmed");
      console.log(`  ✓ ${user.label} funded 0.5 SOL from Oracle`);
    } catch (e) {
      console.log(`  ⚠ ${user.label}: ${e instanceof Error ? e.message : e}`);
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // Phase 1: Create custodial accounts in PostgreSQL
  // ═══════════════════════════════════════════════════════════════════════════
  console.log("=== Phase 1: Custodial accounts ===");
  for (const user of KZ_ALL_USERS) {
    try {
      const secretKey = bs58.encode(user.keypair.secretKey);

      // Check if account exists
      const [existing] = await db
        .select({ id: accounts.id })
        .from(accounts)
        .where(eq(accounts.walletAddress, user.wallet))
        .limit(1);

      let accountId: string;
      if (existing) {
        accountId = existing.id;
      } else {
        accountId = crypto.randomUUID();
        await db.insert(accounts).values({
          id: accountId,
          email: user.email,
          authMethod: "totp",
          totpSecret: null,
          totpVerified: false,
          walletAddress: user.wallet,
          walletType: "custodial",
          encryptedSecretKey: secretKey,
        });
      }

      await db.insert(accountWallets).values({
        accountId,
        walletAddress: user.wallet,
        walletType: "custodial",
        encryptedSecretKey: secretKey,
        isPrimary: true,
      }).onConflictDoNothing();

      console.log(`  ✓ ${user.label} → ${user.wallet.slice(0, 12)}...`);
    } catch (e) {
      console.log(`  ⚠ ${user.label}: ${e instanceof Error ? e.message : e}`);
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // Phase 2: Register users on-chain
  // ═══════════════════════════════════════════════════════════════════════════
  console.log("\n=== Phase 2: Register users on-chain ===");
  const identityProgram = getIdentityProgram();
  const [configPDA] = getIdentityConfigPDA();

  for (const user of KZ_ALL_USERS) {
    try {
      const walletPubkey = new PublicKey(user.wallet);
      const [userPDA] = getUserPDA(walletPubkey);
      const nameHashBytes = Buffer.from(user.nameHash.replace(/^0x/, ""), "hex");

      // Check if already exists on-chain
      let alreadyOnChain = false;
      try {
        await identityProgram.account.user.fetch(userPDA);
        alreadyOnChain = true;
      } catch { /* not found, proceed */ }

      if (!alreadyOnChain) {
        await identityProgram.methods
          .registerUser(Array.from(nameHashBytes) as any)
          .accountsPartial({
            user: userPDA,
            wallet: walletPubkey,
            config: configPDA,
            oracle: oracle.publicKey,
            systemProgram: SYSTEM_PROGRAM_ID,
          })
          .signers([oracle])
          .rpc();
      }

      // Always upsert cache (fixes stale/missing entries from prior runs)
      await db.insert(usersCache).values({
        wallet: user.wallet,
        name: user.name,
        nameHash: user.nameHash,
        role: user.role,
      }).onConflictDoUpdate({
        target: usersCache.wallet,
        set: { name: user.name, nameHash: user.nameHash, role: user.role, syncedAt: new Date() },
      });

      console.log(`  ✓ ${user.label} ${alreadyOnChain ? "already registered" : "registered"}`);
    } catch (e) {
      console.log(`  ✗ ${user.label}: ${e instanceof Error ? e.message : e}`);
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // Phase 3: Grant roles on-chain
  // ═══════════════════════════════════════════════════════════════════════════
  console.log("\n=== Phase 3: Grant roles ===");
  const nonRegularUsers = KZ_ALL_USERS.filter((u) => u.role !== Role.Regular);

  for (const user of nonRegularUsers) {
    try {
      const walletPubkey = new PublicKey(user.wallet);
      const [userPDA] = getUserPDA(walletPubkey);
      const [reputationPDA] = getUserReputationPDA(walletPubkey);
      const anchorRole = roleToAnchorEnum(user.role);

      // Check if reputation account already exists (role already granted)
      let alreadyGranted = false;
      try {
        await identityProgram.account.userReputation.fetch(reputationPDA);
        alreadyGranted = true;
      } catch { /* not found, proceed */ }

      if (!alreadyGranted) {
        await identityProgram.methods
          .grantRole(anchorRole as any)
          .accountsPartial({
            user: userPDA,
            reputation: reputationPDA,
            config: configPDA,
            oracle: oracle.publicKey,
            systemProgram: SYSTEM_PROGRAM_ID,
          })
          .signers([oracle])
          .rpc();
      }

      // Always update cache
      await db.insert(usersCache).values({
        wallet: user.wallet,
        name: user.name,
        nameHash: user.nameHash,
        role: user.role,
      }).onConflictDoUpdate({
        target: usersCache.wallet,
        set: { role: user.role, syncedAt: new Date() },
      });

      console.log(`  ✓ ${user.label} → ${user.role}${alreadyGranted ? " (already granted)" : ""}`);
    } catch (e) {
      console.log(`  ✗ ${user.label}: ${e instanceof Error ? e.message : e}`);
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // Phase 4: Create KYC attestations on-chain
  // ═══════════════════════════════════════════════════════════════════════════
  console.log("\n=== Phase 4: KYC attestations ===");
  const expiresAtTs = Math.floor(Date.now() / 1000) + YEAR_SECONDS;

  for (const user of KZ_ALL_USERS) {
    try {
      const walletPubkey = new PublicKey(user.wallet);
      const [kycPDA] = getKycAttestationPDA(KycProvider.Mock, walletPubkey);

      // Check if exists
      try {
        await identityProgram.account.kycAttestation.fetch(kycPDA);
        console.log(`  ✓ ${user.label} KYC exists`);
        continue;
      } catch { /* not found */ }

      const statusHashBytes = Array.from(Buffer.from(`kz_kyc_${user.label}_valid`).slice(0, 32));
      // Pad to 32 bytes
      while (statusHashBytes.length < 32) statusHashBytes.push(0);

      await identityProgram.methods
        .createKycAttestation(
          { mock: {} } as any,
          statusHashBytes as any,
          new BN(expiresAtTs) as any,
        )
        .accountsPartial({
          kycAttestation: kycPDA,
          wallet: walletPubkey,
          config: configPDA,
          oracle: oracle.publicKey,
          systemProgram: SYSTEM_PROGRAM_ID,
        })
        .signers([oracle])
        .rpc();

      // Cache
      await db.insert(kycAttestations).values({
        wallet: user.wallet,
        provider: KycProvider.Mock,
        statusHash: `0x${Buffer.from(statusHashBytes).toString("hex")}`,
        verifiedAt: new Date(),
        expiresAt: new Date(expiresAtTs * 1000),
        isValid: true,
      }).onConflictDoNothing();

      console.log(`  ✓ ${user.label} KYC created`);
    } catch (e) {
      console.log(`  ✗ ${user.label}: ${e instanceof Error ? e.message : e}`);
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // Phase 5: Create assets on-chain
  // ═══════════════════════════════════════════════════════════════════════════
  console.log("\n=== Phase 5: Create assets ===");
  const assetRegistryProgram = getAssetRegistryProgram();

  for (const asset of KZ_ASSETS) {
    try {
      const assetIdBytes = Buffer.from(asset.assetId.replace(/^0x/, ""), "hex");
      const [assetPDA] = getAssetPDA(assetIdBytes);

      // Check if exists
      try {
        await assetRegistryProgram.account.asset.fetch(assetPDA);
        console.log(`  ✓ ${asset.assetId.slice(0, 16)}... exists`);
        continue;
      } catch { /* not found */ }

      // Owner signs via custodial keypair
      const ownerUser = KZ_ALL_USERS.find((u) => u.wallet === asset.currentOwner);
      if (!ownerUser) {
        console.log(`  ✗ Owner not found for ${asset.assetId.slice(0, 16)}`);
        continue;
      }

      // On-chain description limited to 128 bytes; truncate and keep full text in DB
      const onChainDesc = Buffer.byteLength(asset.description, "utf-8") > 128
        ? Buffer.from(asset.description, "utf-8").subarray(0, 125).toString("utf-8") + "..."
        : asset.description;

      await assetRegistryProgram.methods
        .createAsset(
          Array.from(assetIdBytes) as any,
          onChainDesc,
          asset.verificationThreshold,
        )
        .accountsPartial({
          asset: assetPDA,
          owner: ownerUser.keypair.publicKey,
          systemProgram: SYSTEM_PROGRAM_ID,
        })
        .signers([ownerUser.keypair])
        .rpc();

      console.log(`  ✓ ${asset.description.slice(0, 50)}...`);
    } catch (e) {
      console.log(`  ✗ ${asset.assetId.slice(0, 16)}: ${e instanceof Error ? e.message : e}`);
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // Phase 5b: Advance assets through lifecycle via setAssetStatus
  //           On-chain program enforces strict linear transitions:
  //           PendingVerification → NotaryPreCheck → Verified → PendingEvaluation
  //           → Evaluated → Funding → InLegalPool → LegalProcessing → LegallyBound
  //           → NotaryPostCheck → Fractionalized → Dissolved
  //           (Cancelled branches from most states)
  // ═══════════════════════════════════════════════════════════════════════════
  console.log("\n=== Phase 5b: Advance asset statuses on-chain ===");

  // Ordered lifecycle path (index = step number)
  const LIFECYCLE_PATH: AssetStatus[] = [
    AssetStatus.PendingVerification,  // 0
    AssetStatus.NotaryPreCheck,       // 1
    AssetStatus.Verified,             // 2
    AssetStatus.PendingEvaluation,    // 3
    AssetStatus.Evaluated,            // 4
    AssetStatus.Funding,              // 5
    AssetStatus.InLegalPool,          // 6
    AssetStatus.LegalProcessing,      // 7
    AssetStatus.LegallyBound,         // 8
    AssetStatus.NotaryPostCheck,      // 9
    AssetStatus.Fractionalized,       // 10
    AssetStatus.Dissolved,            // 11
  ];

  const statusToIndex = new Map(LIFECYCLE_PATH.map((s, i) => [s, i]));

  function statusToAnchorEnum(status: AssetStatus): Record<string, object> {
    const map: Record<string, Record<string, object>> = {
      [AssetStatus.PendingVerification]: { pendingVerification: {} },
      [AssetStatus.NotaryPreCheck]: { notaryPreCheck: {} },
      [AssetStatus.Verified]: { verified: {} },
      [AssetStatus.PendingEvaluation]: { pendingEvaluation: {} },
      [AssetStatus.Evaluated]: { evaluated: {} },
      [AssetStatus.Funding]: { funding: {} },
      [AssetStatus.InLegalPool]: { inLegalPool: {} },
      [AssetStatus.LegalProcessing]: { legalProcessing: {} },
      [AssetStatus.LegallyBound]: { legallyBound: {} },
      [AssetStatus.NotaryPostCheck]: { notaryPostCheck: {} },
      [AssetStatus.Fractionalized]: { fractionalized: {} },
      [AssetStatus.Dissolved]: { dissolved: {} },
      [AssetStatus.Cancelled]: { cancelled: {} },
      [AssetStatus.LockedInContract]: { lockedInContract: {} },
    };
    return map[status] ?? { pendingVerification: {} };
  }

  function anchorKeyToStatus(key: string): AssetStatus | null {
    const map: Record<string, AssetStatus> = {
      pendingVerification: AssetStatus.PendingVerification,
      notaryPreCheck: AssetStatus.NotaryPreCheck,
      verified: AssetStatus.Verified,
      pendingEvaluation: AssetStatus.PendingEvaluation,
      evaluated: AssetStatus.Evaluated,
      funding: AssetStatus.Funding,
      inLegalPool: AssetStatus.InLegalPool,
      legalProcessing: AssetStatus.LegalProcessing,
      legallyBound: AssetStatus.LegallyBound,
      notaryPostCheck: AssetStatus.NotaryPostCheck,
      fractionalized: AssetStatus.Fractionalized,
      dissolved: AssetStatus.Dissolved,
      cancelled: AssetStatus.Cancelled,
      lockedInContract: AssetStatus.LockedInContract,
    };
    return map[key] ?? null;
  }

  // For assets that need vaults: target is Evaluated (vault program requires it)
  // For LockedInContract: also target Evaluated (same as vault-eligible)
  // For others: target is their seed status
  function getTargetStatus(seedStatus: AssetStatus): AssetStatus {
    // These statuses come AFTER Evaluated and need vault first
    const VAULT_ELIGIBLE = new Set([
      AssetStatus.Funding, AssetStatus.InLegalPool, AssetStatus.LegalProcessing,
      AssetStatus.LegallyBound, AssetStatus.NotaryPostCheck, AssetStatus.Fractionalized,
      AssetStatus.LockedInContract, AssetStatus.Dissolved,
    ]);
    if (VAULT_ELIGIBLE.has(seedStatus)) return AssetStatus.Evaluated;
    return seedStatus;
  }

  const assetsToAdvance = KZ_ASSETS.filter(a =>
    a.status !== AssetStatus.PendingVerification &&
    a.status !== AssetStatus.Cancelled
  );

  let advancedCount = 0;
  let skippedCount = 0;

  for (const asset of assetsToAdvance) {
    try {
      const assetIdBytes = Buffer.from(asset.assetId.replace(/^0x/, ""), "hex");
      const [assetPDA] = getAssetPDA(assetIdBytes);

      // Fetch current on-chain status
      let currentStatus: AssetStatus;
      try {
        const onChainAsset = await assetRegistryProgram.account.asset.fetch(assetPDA);
        const statusObj = onChainAsset.status as Record<string, unknown>;
        const key = Object.keys(statusObj)[0];
        currentStatus = anchorKeyToStatus(key ?? "") ?? AssetStatus.PendingVerification;
      } catch {
        skippedCount++;
        continue; // Asset not on-chain yet
      }

      const targetStatus = getTargetStatus(asset.status);
      const currentIdx = statusToIndex.get(currentStatus) ?? 0;
      const targetIdx = statusToIndex.get(targetStatus) ?? 0;

      if (currentIdx >= targetIdx) {
        advancedCount++;
        continue; // Already at or past target
      }

      // Walk through each step from current+1 to target
      for (let step = currentIdx + 1; step <= targetIdx; step++) {
        const nextStatus = LIFECYCLE_PATH[step];
        const nextAnchor = statusToAnchorEnum(nextStatus);

        await assetRegistryProgram.methods
          .setAssetStatus(
            Array.from(assetIdBytes) as any,
            nextAnchor as any,
          )
          .accountsPartial({
            asset: assetPDA,
            config: configPDA,
            identityProgram: new PublicKey(config.programs.identity),
            oracle: oracle.publicKey,
          })
          .signers([oracle])
          .rpc();
      }

      advancedCount++;
      if (advancedCount % 20 === 0) {
        console.log(`  ... ${advancedCount}/${assetsToAdvance.length} advanced`);
      }
    } catch (e) {
      console.log(`  ✗ ${asset.assetId.slice(0, 16)} → ${asset.status}: ${e instanceof Error ? e.message.slice(0, 100) : e}`);
    }
  }
  console.log(`  ✓ ${advancedCount} advanced, ${skippedCount} skipped (not on-chain)`);

  // ═══════════════════════════════════════════════════════════════════════════
  // Phase 6: Verification requests (DB only — on-chain verification
  //          requires Validation program which may not be deployed)
  // ═══════════════════════════════════════════════════════════════════════════
  console.log("\n=== Phase 6: Verification requests (DB) ===");
  const verifiers = [...KZ_NOTARIES, ...KZ_APPRAISERS];
  const requests: Array<{
    assetId: string;
    requesterWallet: string;
    verifierWallet: string;
    status: "pending" | "approved" | "rejected" | "signed_on_chain";
    notes: string | null;
  }> = [];

  for (const asset of KZ_ASSETS) {
    const v1 = verifiers[0];
    const v2 = verifiers[1];

    if (asset.status === AssetStatus.PendingVerification) {
      requests.push(
        { assetId: asset.assetId, requesterWallet: asset.currentOwner, verifierWallet: v1.wallet, status: "pending", notes: null },
        { assetId: asset.assetId, requesterWallet: asset.currentOwner, verifierWallet: v2.wallet, status: "pending", notes: null },
      );
    } else if (asset.status === AssetStatus.Cancelled) {
      requests.push(
        { assetId: asset.assetId, requesterWallet: asset.currentOwner, verifierWallet: v1.wallet, status: "rejected", notes: "KZ: Documents incomplete" },
        { assetId: asset.assetId, requesterWallet: asset.currentOwner, verifierWallet: v2.wallet, status: "pending", notes: null },
      );
    } else {
      requests.push(
        { assetId: asset.assetId, requesterWallet: asset.currentOwner, verifierWallet: v1.wallet, status: "signed_on_chain", notes: `KZ: Verified for ${asset.status}` },
        { assetId: asset.assetId, requesterWallet: asset.currentOwner, verifierWallet: v2.wallet, status: "signed_on_chain", notes: `KZ: Threshold met → ${asset.status}` },
      );
      if (asset.verificationThreshold >= 3) {
        requests.push(
          { assetId: asset.assetId, requesterWallet: asset.currentOwner, verifierWallet: verifiers[2].wallet, status: "signed_on_chain", notes: `KZ: Extra verification` },
        );
      }
    }
  }

  try {
    await db.insert(verificationRequests).values(requests).onConflictDoNothing();
    console.log(`  ✓ ${requests.length} verification requests upserted`);
  } catch (e) {
    console.log(`  ⚠ Verification requests: ${e instanceof Error ? e.message.slice(0, 80) : e}`);
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // Phase 7: Initialize vaults on-chain
  // ═══════════════════════════════════════════════════════════════════════════
  console.log("\n=== Phase 7: Vaults ===");
  const vaultProgram = getVaultProgram();

  // Only create vaults for assets past the evaluated stage
  const vaultAssets = KZ_ASSETS.filter((a) => ![
    AssetStatus.PendingVerification,
    AssetStatus.NotaryPreCheck,
    AssetStatus.Verified,
    AssetStatus.PendingEvaluation,
    AssetStatus.Evaluated,
    AssetStatus.Cancelled,
  ].includes(a.status));

  for (const asset of vaultAssets) {
    try {
      const assetIdBytes = Buffer.from(asset.assetId.replace(/^0x/, ""), "hex");
      const [vaultPDA] = getVaultPDA(assetIdBytes);
      const [fractionMintPDA] = getFractionMintPDA(assetIdBytes);

      // Check if exists
      try {
        await vaultProgram.account.vault.fetch(vaultPDA);
        console.log(`  ✓ Vault for ${asset.assetId.slice(0, 16)}... exists`);
        continue;
      } catch { /* not found */ }

      const [assetPDA] = getAssetPDA(assetIdBytes);

      // Owner must match the on-chain asset owner
      const ownerUser = KZ_ALL_USERS.find((u) => u.wallet === asset.currentOwner);
      if (!ownerUser) {
        console.log(`  ✗ Owner not found for vault ${asset.assetId.slice(0, 16)}`);
        continue;
      }

      await (vaultProgram.methods as any)
        .initializeVault(
          Array.from(assetIdBytes),
          new BN(asset.totalSupply ?? 10_000),
        )
        .accountsPartial({
          vault: vaultPDA,
          fractionMint: fractionMintPDA,
          asset: assetPDA,
          assetRegistryProgram: new PublicKey(config.programs.assetRegistry),
          owner: ownerUser.keypair.publicKey,
          tokenProgram: TOKEN_2022_PROGRAM_ID,
          associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
          systemProgram: SYSTEM_PROGRAM_ID,
        })
        .signers([ownerUser.keypair])
        .rpc();

      console.log(`  ✓ Vault for ${asset.description.slice(0, 40)}...`);
    } catch (e) {
      console.log(`  ✗ Vault ${asset.assetId.slice(0, 16)}: ${e instanceof Error ? e.message : e}`);
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // Phase 8: Funding campaigns on-chain
  // ═══════════════════════════════════════════════════════════════════════════
  console.log("\n=== Phase 8: Campaigns ===");
  const auctionProgram = getAuctionProgram();

  for (const campaign of KZ_CAMPAIGNS) {
    try {
      const assetIdBuf = Buffer.from(campaign.assetId.replace(/^0x/, ""), "hex");
      const [campaignPDA] = getFundingCampaignPDA(assetIdBuf);

      // Check if exists
      try {
        await auctionProgram.account.fundingCampaign.fetch(campaignPDA);
        console.log(`  ✓ Campaign for ${campaign.assetId.slice(0, 16)}... exists`);
        continue;
      } catch { /* not found */ }

      const endTimeTs = Math.floor(campaign.endTime.getTime() / 1000);
      const [vaultPDA] = getVaultPDA(assetIdBuf);

      await (auctionProgram.methods as any)
        .createFundingCampaign(
          Array.from(assetIdBuf),
          new BN(endTimeTs),
          new PublicKey(campaign.paymentMint),
        )
        .accountsPartial({
          campaign: campaignPDA,
          vault: vaultPDA,
          vaultProgram: new PublicKey(config.programs.vault),
          seller: oracle.publicKey,
          systemProgram: SYSTEM_PROGRAM_ID,
        })
        .signers([oracle])
        .rpc();

      console.log(`  ✓ Campaign for ${campaign.assetId.slice(0, 16)}...`);
    } catch (e) {
      console.log(`  ✗ Campaign ${campaign.assetId.slice(0, 16)}: ${e instanceof Error ? e.message : e}`);
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // Phase 9: Buyout auctions on-chain
  // ═══════════════════════════════════════════════════════════════════════════
  console.log("\n=== Phase 9: Buyouts ===");

  for (const buyout of KZ_BUYOUTS) {
    try {
      const assetIdBuf = Buffer.from(buyout.assetId.replace(/^0x/, ""), "hex");
      const buyoutIdBuf = Buffer.from(buyout.buyoutId.replace(/^0x/, ""), "hex");
      const [buyoutPDA] = getBuyoutAuctionPDA(assetIdBuf, buyoutIdBuf);

      // Check if exists
      try {
        await auctionProgram.account.buyoutAuction.fetch(buyoutPDA);
        console.log(`  ✓ Buyout ${buyout.buyoutId.slice(0, 16)}... exists`);
        continue;
      } catch { /* not found */ }

      const deadlineTs = Math.floor(buyout.voteDeadline.getTime() / 1000);
      const [vaultPDA] = getVaultPDA(assetIdBuf);

      await (auctionProgram.methods as any)
        .proposeBuyout(
          Array.from(assetIdBuf),
          Array.from(buyoutIdBuf),
          new BN(buyout.offerPerToken),
          new BN(deadlineTs),
          buyout.quorumBps,
          new PublicKey("So11111111111111111111111111111111111111112"), // wSOL
        )
        .accountsPartial({
          buyout: buyoutPDA,
          vault: vaultPDA,
          vaultProgram: new PublicKey(config.programs.vault),
          proposer: oracle.publicKey,
          systemProgram: SYSTEM_PROGRAM_ID,
        })
        .signers([oracle])
        .rpc();

      console.log(`  ✓ Buyout ${buyout.buyoutId.slice(0, 16)}...`);
    } catch (e) {
      console.log(`  ✗ Buyout ${buyout.buyoutId.slice(0, 16)}: ${e instanceof Error ? e.message : e}`);
    }
  }

  console.log("\n=== Kazakhstan devnet seed complete ===");
  console.log(`  Users: ${KZ_ALL_USERS.length}`);
  console.log(`  Assets: ${KZ_ASSETS.length}`);
  console.log(`  Vaults: ${vaultAssets.length}`);
  console.log(`  Campaigns: ${KZ_CAMPAIGNS.length}`);
  console.log(`  Buyouts: ${KZ_BUYOUTS.length}`);
  console.log(`  Verification requests: ${requests.length}`);
}

main().catch((err) => {
  console.error("KZ devnet seed failed:", err);
  process.exit(1);
});

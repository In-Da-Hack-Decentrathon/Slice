/**
 * Kazakhstan DB seed — populates PostgreSQL tables for mock mode.
 * Run: bun run src/db/seeds/index.ts kz
 */
import { eq } from "drizzle-orm";
import { db } from "../index";
import { usersCache, kycAttestations, verificationRequests, accounts, accountWallets } from "../schema";
import bs58 from "bs58";
import {
  KZ_ALL_USERS,
  KZ_NOTARIES,
  KZ_APPRAISERS,
  KZ_ASSETS,
} from "./kz-data";
import { AssetStatus, ReviewStatus } from "../../shared/types";

const YEAR = 365 * 86400000;

export async function seedKazakhstanData() {
  console.log("Seeding Kazakhstan DB data...");

  // ─── 1. Accounts (custodial wallets) ─────────────────────────────────────────

  for (const u of KZ_ALL_USERS) {
    const secretKey = bs58.encode(u.keypair.secretKey);

    // Check if account already exists by wallet
    const [existing] = await db
      .select({ id: accounts.id })
      .from(accounts)
      .where(eq(accounts.walletAddress, u.wallet))
      .limit(1);

    let accountId: string;
    if (existing) {
      accountId = existing.id;
    } else {
      accountId = crypto.randomUUID();
      await db.insert(accounts).values({
        id: accountId,
        email: u.email,
        authMethod: "totp",
        totpSecret: null,
        totpVerified: false,
        walletAddress: u.wallet,
        walletType: "custodial",
        encryptedSecretKey: secretKey,
      });
    }

    await db.insert(accountWallets).values({
      accountId,
      walletAddress: u.wallet,
      walletType: "custodial",
      encryptedSecretKey: secretKey,
      isPrimary: true,
    }).onConflictDoNothing();
  }
  console.log(`  ${KZ_ALL_USERS.length} KZ custodial accounts inserted`);

  // ─── 2. Users cache ──────────────────────────────────────────────────────────

  const userRows = KZ_ALL_USERS.map((u) => ({
    wallet: u.wallet,
    name: u.name,
    nameHash: u.nameHash,
    role: u.role,
    createdAt: new Date(),
  }));

  await db.insert(usersCache).values(userRows).onConflictDoNothing();
  console.log(`  ${userRows.length} KZ users inserted`);

  // ─── 3. KYC attestations ─────────────────────────────────────────────────────

  const kycRows = KZ_ALL_USERS.map((u) => ({
    wallet: u.wallet,
    provider: 255, // Mock
    statusHash: `0xkz_kyc_${u.label}_valid`,
    verifiedAt: new Date(),
    expiresAt: new Date(Date.now() + YEAR),
    isValid: true,
  }));

  await db.insert(kycAttestations).values(kycRows).onConflictDoNothing();
  console.log(`  ${kycRows.length} KZ KYC attestations inserted`);

  // ─── 4. Verification requests ────────────────────────────────────────────────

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

    switch (asset.status) {
      case AssetStatus.PendingVerification:
        // All pending
        requests.push(
          { assetId: asset.assetId, requesterWallet: asset.currentOwner, verifierWallet: v1.wallet, status: "pending", notes: null },
          { assetId: asset.assetId, requesterWallet: asset.currentOwner, verifierWallet: v2.wallet, status: "pending", notes: null },
        );
        break;

      case AssetStatus.NotaryPreCheck:
        // Both signed, awaiting notary check
        requests.push(
          { assetId: asset.assetId, requesterWallet: asset.currentOwner, verifierWallet: v1.wallet, status: "signed_on_chain", notes: "KZ: Docs verified" },
          { assetId: asset.assetId, requesterWallet: asset.currentOwner, verifierWallet: v2.wallet, status: "signed_on_chain", notes: "KZ: Threshold met" },
        );
        break;

      case AssetStatus.Cancelled:
        // Rejected or incomplete
        requests.push(
          { assetId: asset.assetId, requesterWallet: asset.currentOwner, verifierWallet: v1.wallet, status: "rejected", notes: "KZ: Documents incomplete" },
          { assetId: asset.assetId, requesterWallet: asset.currentOwner, verifierWallet: v2.wallet, status: "pending", notes: null },
        );
        break;

      default:
        // Fully verified for all other statuses (post-verification)
        requests.push(
          { assetId: asset.assetId, requesterWallet: asset.currentOwner, verifierWallet: v1.wallet, status: "signed_on_chain", notes: `KZ: Verified for ${asset.status}` },
          { assetId: asset.assetId, requesterWallet: asset.currentOwner, verifierWallet: v2.wallet, status: "signed_on_chain", notes: `KZ: Threshold met → ${asset.status}` },
        );
        // Add a third verifier for assets with threshold 3
        if (asset.verificationThreshold >= 3) {
          const v3 = verifiers[2];
          requests.push(
            { assetId: asset.assetId, requesterWallet: asset.currentOwner, verifierWallet: v3.wallet, status: "signed_on_chain", notes: `KZ: Additional verification for ${asset.status}` },
          );
        }
        break;
    }
  }

  await db.insert(verificationRequests).values(requests);
  console.log(`  ${requests.length} KZ verification requests inserted`);

  console.log("Kazakhstan DB data seeded successfully\n");
}

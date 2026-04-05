import { db } from "../index";
import { usersCache, verificationRequests, kycAttestations } from "../schema";

const YEAR = 365 * 86400000;

/**
 * Seed 2: MOCK devnet blockchain simulation
 *
 * Simulates what the DB looks like after syncing with on-chain PDAs.
 * Uses MOCK_ prefix on all IDs. Includes realistic wallet addresses
 * and diverse scenarios: verified/pending/locked assets, mixed KYC providers,
 * deals at various stages.
 */
export async function seedMockBlockchain() {
  console.log("Seeding MOCK blockchain (devnet) data...");

  // ─── Users (on-chain User PDAs synced to cache) ──────────────────────────

  const users = [
    // Oracle
    { wallet: "MOCK_CHAIN_ORACLE_BackendAuth0r1tyKP11111111", name: "MOCK Oracle Backend", nameHash: "0xmock_chain_oracle_hash", role: "verifier" as const },

    // Regular users with Sumsub KYC (simulated production)
    { wallet: "MOCK_CHAIN_USER_01_7xKXtg2CW87d97TXJSDpbD5", name: "MOCK Dmitry Kuznetsov", nameHash: "0xmock_chain_dmitry_hash", role: "regular" as const },
    { wallet: "MOCK_CHAIN_USER_02_9WzDXwBbmkg8ZTbNMqUxvQR", name: "MOCK Elena Volkova", nameHash: "0xmock_chain_elena_hash", role: "regular" as const },
    { wallet: "MOCK_CHAIN_USER_03_3Fwc9Bnqh5Kf8GQgJ5PeADT", name: "MOCK Alexey Morozov", nameHash: "0xmock_chain_alexey_hash", role: "regular" as const },
    { wallet: "MOCK_CHAIN_USER_04_5HpLDc2FPSzYg8JKa3nBx9W", name: "MOCK Natalia Petrova", nameHash: "0xmock_chain_natalia_hash", role: "regular" as const },
    { wallet: "MOCK_CHAIN_USER_05_8KmNpRtV2XwA4FhQs6JcE7Y", name: "MOCK Sergey Ivanov", nameHash: "0xmock_chain_sergey_hash", role: "regular" as const },

    // No KYC user
    { wallet: "MOCK_CHAIN_USER_06_2BvCqWxZ9MkF7GdHj4LsP8N", name: "MOCK Pavel NoKyc", nameHash: "0xmock_chain_pavel_nokyc", role: "regular" as const },

    // Expired KYC user
    { wallet: "MOCK_CHAIN_USER_07_6TnYpQrS3WkA8FhXj5LdC9M", name: "MOCK Maria Expired", nameHash: "0xmock_chain_maria_expired", role: "regular" as const },

    // Verifiers (promoted by Oracle)
    { wallet: "MOCK_CHAIN_VERIFIER_01_NotarySm1rn0vaMA111111", name: "MOCK Notary Smirnova M.A.", nameHash: "0xmock_chain_smirnova_hash", role: "verifier" as const },
    { wallet: "MOCK_CHAIN_VERIFIER_02_AppraiserK0zl0vIV22222", name: "MOCK Appraiser Kozlov I.V.", nameHash: "0xmock_chain_kozlov_hash", role: "verifier" as const },
    { wallet: "MOCK_CHAIN_VERIFIER_03_Aud1t0rN0v1k0vSP33333", name: "MOCK Auditor Novikov S.P.", nameHash: "0xmock_chain_novikov_hash", role: "verifier" as const },
  ];

  await db.insert(usersCache).values(users).onConflictDoNothing();
  console.log(`  ${users.length} MOCK chain users synced`);

  // ─── KYC Attestations (mixed providers) ──────────────────────────────────

  const kyc = [
    // Oracle — Mock provider
    { wallet: users[0].wallet, provider: 255, statusHash: "0xmock_chain_kyc_oracle", verifiedAt: new Date(), expiresAt: new Date(Date.now() + YEAR), isValid: true },

    // Users 1-3 — Sumsub (simulated production KYC)
    { wallet: users[1].wallet, provider: 0, statusHash: "0xmock_chain_kyc_sumsub_dmitry_a1b2c3", verifiedAt: new Date(Date.now() - 30 * 86400000), expiresAt: new Date(Date.now() + YEAR), isValid: true },
    { wallet: users[2].wallet, provider: 0, statusHash: "0xmock_chain_kyc_sumsub_elena_d4e5f6", verifiedAt: new Date(Date.now() - 15 * 86400000), expiresAt: new Date(Date.now() + YEAR), isValid: true },
    { wallet: users[3].wallet, provider: 0, statusHash: "0xmock_chain_kyc_sumsub_alexey_g7h8i9", verifiedAt: new Date(Date.now() - 7 * 86400000), expiresAt: new Date(Date.now() + YEAR), isValid: true },

    // User 4 — Mock provider (devnet testing)
    { wallet: users[4].wallet, provider: 255, statusHash: "0xmock_chain_kyc_mock_natalia", verifiedAt: new Date(), expiresAt: new Date(Date.now() + YEAR), isValid: true },

    // User 5 — Binance KYC (simulated)
    { wallet: users[5].wallet, provider: 1, statusHash: "0xmock_chain_kyc_binance_sergey_j1k2", verifiedAt: new Date(Date.now() - 60 * 86400000), expiresAt: new Date(Date.now() + YEAR), isValid: true },

    // User 6 — NO KYC (no record)

    // User 7 — Expired KYC
    { wallet: users[7].wallet, provider: 0, statusHash: "0xmock_chain_kyc_sumsub_maria_expired", verifiedAt: new Date(Date.now() - 400 * 86400000), expiresAt: new Date(Date.now() - 35 * 86400000), isValid: true },

    // Verifiers — Mock provider
    { wallet: users[8].wallet, provider: 255, statusHash: "0xmock_chain_kyc_verifier_smirnova", verifiedAt: new Date(), expiresAt: new Date(Date.now() + YEAR), isValid: true },
    { wallet: users[9].wallet, provider: 255, statusHash: "0xmock_chain_kyc_verifier_kozlov", verifiedAt: new Date(), expiresAt: new Date(Date.now() + YEAR), isValid: true },
    { wallet: users[10].wallet, provider: 255, statusHash: "0xmock_chain_kyc_verifier_novikov", verifiedAt: new Date(), expiresAt: new Date(Date.now() + YEAR), isValid: true },
  ];

  await db.insert(kycAttestations).values(kyc).onConflictDoNothing();
  console.log(`  ${kyc.length} MOCK chain KYC attestations synced`);

  // ─── Verification Requests (on-chain AssetVerification PDAs) ─────────────

  const V1 = users[8].wallet;  // Notary Smirnova
  const V2 = users[9].wallet;  // Appraiser Kozlov
  const V3 = users[10].wallet; // Auditor Novikov

  const requests = [
    // MOCK_CHAIN_ASSET_APT_MOSCOW — Apartment Moscow — fully verified (2/2), VERIFIED status
    { assetId: "MOCK_CHAIN_ASSET_APT_MOSCOW", requesterWallet: users[1].wallet, verifierWallet: V1, status: "signed_on_chain" as const, notes: "MOCK on-chain tx: 5Uj8rT... | AssetVerification PDA index 0" },
    { assetId: "MOCK_CHAIN_ASSET_APT_MOSCOW", requesterWallet: users[1].wallet, verifierWallet: V2, status: "signed_on_chain" as const, notes: "MOCK on-chain tx: 9Kp3mN... | PDA index 1 | Threshold 2/2 met → VERIFIED" },

    // MOCK_CHAIN_ASSET_APT_SPB — Apartment SPB — 1/2, PENDING_VERIFICATION
    { assetId: "MOCK_CHAIN_ASSET_APT_SPB", requesterWallet: users[2].wallet, verifierWallet: V1, status: "signed_on_chain" as const, notes: "MOCK on-chain tx: 3Rm7xQ... | PDA index 0" },
    { assetId: "MOCK_CHAIN_ASSET_APT_SPB", requesterWallet: users[2].wallet, verifierWallet: V3, status: "approved" as const, notes: "MOCK: Web2 approved, awaiting on-chain signature" },

    // MOCK_CHAIN_ASSET_CAR_BMW — BMW X5 — fully verified, LOCKED_IN_CONTRACT (in a deal)
    { assetId: "MOCK_CHAIN_ASSET_CAR_BMW", requesterWallet: users[1].wallet, verifierWallet: V2, status: "signed_on_chain" as const, notes: "MOCK on-chain tx: 7Bx2nM... | VIN verified" },
    { assetId: "MOCK_CHAIN_ASSET_CAR_BMW", requesterWallet: users[1].wallet, verifierWallet: V3, status: "signed_on_chain" as const, notes: "MOCK on-chain tx: 1Dp4kR... | Threshold 2/2 → VERIFIED → then LOCKED" },

    // MOCK_CHAIN_ASSET_CAR_TESLA — Tesla Model 3 — fully pending
    { assetId: "MOCK_CHAIN_ASSET_CAR_TESLA", requesterWallet: users[3].wallet, verifierWallet: V1, status: "pending" as const },
    { assetId: "MOCK_CHAIN_ASSET_CAR_TESLA", requesterWallet: users[3].wallet, verifierWallet: V2, status: "pending" as const },

    // MOCK_CHAIN_ASSET_LAND_KRASNODAR — Land plot — fully verified
    { assetId: "MOCK_CHAIN_ASSET_LAND_KRASNODAR", requesterWallet: users[2].wallet, verifierWallet: V1, status: "signed_on_chain" as const, notes: "MOCK on-chain tx: 4Fv6jH... | Cadastral confirmed" },
    { assetId: "MOCK_CHAIN_ASSET_LAND_KRASNODAR", requesterWallet: users[2].wallet, verifierWallet: V2, status: "signed_on_chain" as const, notes: "MOCK on-chain tx: 8Gw3pL... | Boundary survey OK" },

    // MOCK_CHAIN_ASSET_LAND_SOCHI — Land Sochi — rejected
    { assetId: "MOCK_CHAIN_ASSET_LAND_SOCHI", requesterWallet: users[4].wallet, verifierWallet: V1, status: "rejected" as const, notes: "MOCK: Protected nature zone, cannot register" },
    { assetId: "MOCK_CHAIN_ASSET_LAND_SOCHI", requesterWallet: users[4].wallet, verifierWallet: V3, status: "rejected" as const, notes: "MOCK: Confirms — zone restriction applies" },

    // MOCK_CHAIN_ASSET_ART_PAINTING — Art painting — 1/3, needs more signatures
    { assetId: "MOCK_CHAIN_ASSET_ART_PAINTING", requesterWallet: users[4].wallet, verifierWallet: V2, status: "signed_on_chain" as const, notes: "MOCK on-chain tx: 2Cs5tK... | Provenance certificate OK" },
    { assetId: "MOCK_CHAIN_ASSET_ART_PAINTING", requesterWallet: users[4].wallet, verifierWallet: V1, status: "approved" as const, notes: "MOCK: Authenticity confirmed on Web2" },
    { assetId: "MOCK_CHAIN_ASSET_ART_PAINTING", requesterWallet: users[4].wallet, verifierWallet: V3, status: "pending" as const },

    // MOCK_CHAIN_ASSET_BOND_01 — Tokenized bond — fully verified
    { assetId: "MOCK_CHAIN_ASSET_BOND_01", requesterWallet: users[5].wallet, verifierWallet: V1, status: "signed_on_chain" as const, notes: "MOCK on-chain tx: 6Hn9wP... | Bond issuance confirmed" },
    { assetId: "MOCK_CHAIN_ASSET_BOND_01", requesterWallet: users[5].wallet, verifierWallet: V3, status: "signed_on_chain" as const, notes: "MOCK on-chain tx: 0Jq1xS... | Compliance check passed" },

    // MOCK_CHAIN_ASSET_YACHT_01 — Yacht — verified, LOCKED (in active deal)
    { assetId: "MOCK_CHAIN_ASSET_YACHT_01", requesterWallet: users[1].wallet, verifierWallet: V1, status: "signed_on_chain" as const, notes: "MOCK on-chain tx: 5Kt2yU... | Marine registry confirmed" },
    { assetId: "MOCK_CHAIN_ASSET_YACHT_01", requesterWallet: users[1].wallet, verifierWallet: V2, status: "signed_on_chain" as const, notes: "MOCK on-chain tx: 9Lv3zW... | Insurance survey passed" },

    // MOCK_CHAIN_ASSET_IP_PATENT — Patent — rejected
    { assetId: "MOCK_CHAIN_ASSET_IP_PATENT", requesterWallet: users[3].wallet, verifierWallet: V3, status: "rejected" as const, notes: "MOCK: Patent expired in 2024, not valid" },
    { assetId: "MOCK_CHAIN_ASSET_IP_PATENT", requesterWallet: users[3].wallet, verifierWallet: V1, status: "rejected" as const, notes: "MOCK: Confirms — patent lapsed" },

    // MOCK_CHAIN_ASSET_EQUIPMENT_01 — Industrial equipment — pending
    { assetId: "MOCK_CHAIN_ASSET_EQUIPMENT_01", requesterWallet: users[5].wallet, verifierWallet: V2, status: "pending" as const },
    { assetId: "MOCK_CHAIN_ASSET_EQUIPMENT_01", requesterWallet: users[5].wallet, verifierWallet: V3, status: "pending" as const },

    // MOCK_CHAIN_ASSET_JEWELRY_01 — Jewelry — approved on Web2, not yet signed
    { assetId: "MOCK_CHAIN_ASSET_JEWELRY_01", requesterWallet: users[4].wallet, verifierWallet: V1, status: "approved" as const, notes: "MOCK: GIA certificate matches" },
    { assetId: "MOCK_CHAIN_ASSET_JEWELRY_01", requesterWallet: users[4].wallet, verifierWallet: V2, status: "approved" as const, notes: "MOCK: Insurance appraisal confirmed" },
  ];

  await db.insert(verificationRequests).values(requests);
  console.log(`  ${requests.length} MOCK chain verification records synced`);

  console.log("MOCK blockchain (devnet) data seeded successfully\n");
}

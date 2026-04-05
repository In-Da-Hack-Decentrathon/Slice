import { db } from "../index";
import { usersCache, verificationRequests, kycAttestations } from "../schema";

const YEAR = 365 * 86400000;

/**
 * Seed 1: MOCK DB-level data (Web2 layer, no blockchain)
 *
 * Covers: all user roles, KYC states (valid/expired/revoked/none),
 * verification requests in all ReviewStatus states, multiple asset types.
 */
export async function seedMockData() {
  console.log("Seeding MOCK DB data...");

  // ─── Users ───────────────────────────────────────────────────────────────

  const users = [
    // Regular users with KYC
    { wallet: "MOCK_REGULAR_01_AaBbCcDdEeFfGgHh11111111111", name: "Alice Ivanova", nameHash: "0xmock_hash_alice_001", role: "regular" as const },
    { wallet: "MOCK_REGULAR_02_BbCcDdEeFfGgHhIi22222222222", name: "Bob Petrov", nameHash: "0xmock_hash_bob_002", role: "regular" as const },
    { wallet: "MOCK_REGULAR_03_CcDdEeFfGgHhIiJj33333333333", name: "Charlie Sidorov", nameHash: "0xmock_hash_charlie_003", role: "regular" as const },
    { wallet: "MOCK_REGULAR_04_DdEeFfGgHhIiJjKk44444444444", name: "Diana Orlova", nameHash: "0xmock_hash_diana_004", role: "regular" as const },
    { wallet: "MOCK_REGULAR_05_EeFfGgHhIiJjKkLl55555555555", name: "Evgeny Sokolov", nameHash: "0xmock_hash_evgeny_005", role: "regular" as const },

    // Verifiers
    { wallet: "MOCK_VERIFIER_01_NotarySmirnovaMA111111111", name: "Notary Smirnova M.A.", nameHash: "0xmock_hash_smirnova_v01", role: "verifier" as const },
    { wallet: "MOCK_VERIFIER_02_AppraiserKozlovIV22222222", name: "Appraiser Kozlov I.V.", nameHash: "0xmock_hash_kozlov_v02", role: "verifier" as const },
    { wallet: "MOCK_VERIFIER_03_AuditorNovikovSP33333333", name: "Auditor Novikov S.P.", nameHash: "0xmock_hash_novikov_v03", role: "verifier" as const },
    { wallet: "MOCK_VERIFIER_04_RegistrarBelovaEA4444444", name: "Registrar Belova E.A.", nameHash: "0xmock_hash_belova_v04", role: "verifier" as const },

    // Admin / Oracle
    { wallet: "MOCK_ORACLE_01_BackendAuthorityKeypair1111", name: "Oracle Backend", nameHash: "0xmock_hash_oracle_001", role: "verifier" as const },

    // Users without KYC (edge cases)
    { wallet: "MOCK_NO_KYC_01_FfGgHhIiJjKkLlMm66666666666", name: "Frank NoKyc", nameHash: "0xmock_hash_frank_nokyc", role: "regular" as const },
    { wallet: "MOCK_NO_KYC_02_GgHhIiJjKkLlMmNn77777777777", name: "Grace NewUser", nameHash: "0xmock_hash_grace_nokyc", role: "regular" as const },

    // Users with expired/revoked KYC
    { wallet: "MOCK_EXPIRED_KYC_01_HhIiJjKkLlMmNnOo888888", name: "Henry Expired", nameHash: "0xmock_hash_henry_expired", role: "regular" as const },
    { wallet: "MOCK_REVOKED_KYC_01_IiJjKkLlMmNnOoPp999999", name: "Irene Revoked", nameHash: "0xmock_hash_irene_revoked", role: "regular" as const },
  ];

  await db.insert(usersCache).values(users).onConflictDoNothing();
  console.log(`  ${users.length} MOCK users inserted`);

  // ─── KYC Attestations ────────────────────────────────────────────────────

  const kyc = [
    // Valid KYC (Mock provider = 255)
    { wallet: users[0].wallet, provider: 255, statusHash: "0xmock_kyc_alice_valid", verifiedAt: new Date(), expiresAt: new Date(Date.now() + YEAR), isValid: true },
    { wallet: users[1].wallet, provider: 255, statusHash: "0xmock_kyc_bob_valid", verifiedAt: new Date(), expiresAt: new Date(Date.now() + YEAR), isValid: true },
    { wallet: users[2].wallet, provider: 255, statusHash: "0xmock_kyc_charlie_valid", verifiedAt: new Date(), expiresAt: new Date(Date.now() + YEAR), isValid: true },
    { wallet: users[3].wallet, provider: 255, statusHash: "0xmock_kyc_diana_valid", verifiedAt: new Date(), expiresAt: new Date(Date.now() + YEAR), isValid: true },
    { wallet: users[4].wallet, provider: 255, statusHash: "0xmock_kyc_evgeny_valid", verifiedAt: new Date(), expiresAt: new Date(Date.now() + YEAR), isValid: true },

    // Verifier KYC
    { wallet: users[5].wallet, provider: 255, statusHash: "0xmock_kyc_smirnova_valid", verifiedAt: new Date(), expiresAt: new Date(Date.now() + YEAR), isValid: true },
    { wallet: users[6].wallet, provider: 255, statusHash: "0xmock_kyc_kozlov_valid", verifiedAt: new Date(), expiresAt: new Date(Date.now() + YEAR), isValid: true },
    { wallet: users[7].wallet, provider: 255, statusHash: "0xmock_kyc_novikov_valid", verifiedAt: new Date(), expiresAt: new Date(Date.now() + YEAR), isValid: true },
    { wallet: users[8].wallet, provider: 255, statusHash: "0xmock_kyc_belova_valid", verifiedAt: new Date(), expiresAt: new Date(Date.now() + YEAR), isValid: true },

    // Oracle KYC
    { wallet: users[9].wallet, provider: 255, statusHash: "0xmock_kyc_oracle_valid", verifiedAt: new Date(), expiresAt: new Date(Date.now() + YEAR), isValid: true },

    // NO KYC for users[10] (MOCK_NO_KYC_01) and users[11] (MOCK_NO_KYC_02)

    // Expired KYC
    { wallet: users[12].wallet, provider: 255, statusHash: "0xmock_kyc_henry_expired", verifiedAt: new Date(Date.now() - 400 * 86400000), expiresAt: new Date(Date.now() - 35 * 86400000), isValid: true },

    // Revoked KYC
    { wallet: users[13].wallet, provider: 255, statusHash: "0xmock_kyc_irene_revoked", verifiedAt: new Date(Date.now() - 60 * 86400000), expiresAt: new Date(Date.now() + YEAR), isValid: false },
  ];

  await db.insert(kycAttestations).values(kyc).onConflictDoNothing();
  console.log(`  ${kyc.length} MOCK KYC attestations inserted`);

  // ─── Verification Requests ───────────────────────────────────────────────

  const V1 = users[5].wallet; // Notary Smirnova
  const V2 = users[6].wallet; // Appraiser Kozlov
  const V3 = users[7].wallet; // Auditor Novikov
  const V4 = users[8].wallet; // Registrar Belova

  const requests = [
    // MOCK_ASSET_APT_01 — Apartment Moscow — fully verified (2/2)
    { assetId: "MOCK_ASSET_APT_01", requesterWallet: users[0].wallet, verifierWallet: V1, status: "signed_on_chain" as const, notes: "MOCK: Ownership docs verified" },
    { assetId: "MOCK_ASSET_APT_01", requesterWallet: users[0].wallet, verifierWallet: V2, status: "signed_on_chain" as const, notes: "MOCK: Appraisal confirmed, threshold met → VERIFIED" },

    // MOCK_ASSET_APT_02 — Apartment SPB — 1/2 verified, one pending
    { assetId: "MOCK_ASSET_APT_02", requesterWallet: users[1].wallet, verifierWallet: V1, status: "signed_on_chain" as const, notes: "MOCK: Notary confirmed ownership" },
    { assetId: "MOCK_ASSET_APT_02", requesterWallet: users[1].wallet, verifierWallet: V3, status: "pending" as const },

    // MOCK_ASSET_CAR_01 — BMW X5 — approved on Web2, awaiting chain signature
    { assetId: "MOCK_ASSET_CAR_01", requesterWallet: users[1].wallet, verifierWallet: V1, status: "approved" as const, notes: "MOCK: VIN matches, docs OK" },
    { assetId: "MOCK_ASSET_CAR_01", requesterWallet: users[1].wallet, verifierWallet: V4, status: "pending" as const },

    // MOCK_ASSET_CAR_02 — Tesla Model 3 — fully pending
    { assetId: "MOCK_ASSET_CAR_02", requesterWallet: users[2].wallet, verifierWallet: V2, status: "pending" as const },
    { assetId: "MOCK_ASSET_CAR_02", requesterWallet: users[2].wallet, verifierWallet: V3, status: "pending" as const },

    // MOCK_ASSET_LAND_01 — Land plot Krasnodar — fully verified
    { assetId: "MOCK_ASSET_LAND_01", requesterWallet: users[2].wallet, verifierWallet: V1, status: "signed_on_chain" as const, notes: "MOCK: Cadastral number confirmed" },
    { assetId: "MOCK_ASSET_LAND_01", requesterWallet: users[2].wallet, verifierWallet: V4, status: "signed_on_chain" as const, notes: "MOCK: Survey boundaries match" },

    // MOCK_ASSET_LAND_02 — Land plot Sochi — rejected
    { assetId: "MOCK_ASSET_LAND_02", requesterWallet: users[3].wallet, verifierWallet: V1, status: "rejected" as const, notes: "MOCK: Land has encumbrances not disclosed" },
    { assetId: "MOCK_ASSET_LAND_02", requesterWallet: users[3].wallet, verifierWallet: V2, status: "pending" as const },

    // MOCK_ASSET_ART_01 — Painting "Sunset" — 1/3 verified
    { assetId: "MOCK_ASSET_ART_01", requesterWallet: users[3].wallet, verifierWallet: V2, status: "signed_on_chain" as const, notes: "MOCK: Authenticity certificate verified" },
    { assetId: "MOCK_ASSET_ART_01", requesterWallet: users[3].wallet, verifierWallet: V3, status: "approved" as const, notes: "MOCK: Provenance check passed" },
    { assetId: "MOCK_ASSET_ART_01", requesterWallet: users[3].wallet, verifierWallet: V4, status: "pending" as const },

    // MOCK_ASSET_TOKEN_01 — Tokenized bond — fully verified
    { assetId: "MOCK_ASSET_TOKEN_01", requesterWallet: users[4].wallet, verifierWallet: V1, status: "signed_on_chain" as const, notes: "MOCK: Bond issuance confirmed" },
    { assetId: "MOCK_ASSET_TOKEN_01", requesterWallet: users[4].wallet, verifierWallet: V3, status: "signed_on_chain" as const, notes: "MOCK: Compliance check passed" },

    // MOCK_ASSET_EQUIPMENT_01 — Industrial equipment — pending review
    { assetId: "MOCK_ASSET_EQUIPMENT_01", requesterWallet: users[4].wallet, verifierWallet: V2, status: "pending" as const },
    { assetId: "MOCK_ASSET_EQUIPMENT_01", requesterWallet: users[4].wallet, verifierWallet: V4, status: "pending" as const },

    // MOCK_ASSET_IP_01 — Patent/IP — rejected by one, pending by another
    { assetId: "MOCK_ASSET_IP_01", requesterWallet: users[0].wallet, verifierWallet: V3, status: "rejected" as const, notes: "MOCK: Patent expired in 2024" },
    { assetId: "MOCK_ASSET_IP_01", requesterWallet: users[0].wallet, verifierWallet: V4, status: "pending" as const },

    // MOCK_ASSET_VEHICLE_01 — Yacht — 2/2 verified
    { assetId: "MOCK_ASSET_VEHICLE_01", requesterWallet: users[0].wallet, verifierWallet: V1, status: "signed_on_chain" as const, notes: "MOCK: Marine registry confirmed" },
    { assetId: "MOCK_ASSET_VEHICLE_01", requesterWallet: users[0].wallet, verifierWallet: V2, status: "signed_on_chain" as const, notes: "MOCK: Insurance survey passed" },
  ];

  await db.insert(verificationRequests).values(requests);
  console.log(`  ${requests.length} MOCK verification requests inserted`);

  console.log("MOCK DB data seeded successfully\n");
}

/**
 * Kazakhstan seed data — pure constants, no side effects.
 * Used by both DB seed (seed-kazakhstan.ts) and in-memory seed (seed-kz-inmemory.ts)
 * and devnet seed (scripts/seed-kz-devnet.ts).
 *
 * ~200 assets, ~80 vaults, ~60 campaigns, ~25 buyouts, ~20 markets, ~30 deals.
 */
import { Keypair } from "@solana/web3.js";
import { createHash } from "crypto";
import { Role, AssetStatus, PublicationStatus, VaultStatus, CampaignStatus, BuyoutStatus, AgreementStatus, AgreementType, AddendumType, ForcedTransferReason, SettlementStatus } from "../../shared/types";
import type { Agreement, Payment } from "../../domains/agreement/entities/agreement";
import type { AgreementVote } from "../../domains/agreement/entities/agreement-vote";
import type { Asset, AssetDocument } from "../../domains/asset/entities/asset";
import type { Vault } from "../../domains/vault/entities/vault";
import type { FundingCampaign } from "../../domains/auction/entities/funding-campaign";
import type { BuyoutAuction } from "../../domains/auction/entities/buyout-auction";
import type { InvestorDeposit } from "../../domains/auction/entities/investor-deposit";
import type { BuyoutVote } from "../../domains/auction/entities/buyout-vote";
import type { MarketConfig } from "../../domains/market/entities/market-config";
import type { SettlementBatch } from "../../domains/market/entities/settlement-batch";

const DAY = 86400000;

// ─── Deterministic helpers ───────────────────────────────────────────────────

function deterministicKeypair(label: string): Keypair {
  const seed = createHash("sha256").update(label).digest();
  return Keypair.fromSeed(seed);
}

function keccak256(input: string): string {
  return "0x" + createHash("sha3-256").update(input).digest("hex");
}

/** Deterministic pseudo-random from seed (0..1). */
function seededRandom(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 49297;
  return x - Math.floor(x);
}

/** Deterministic int in range [min, max]. */
function seededInt(seed: number, min: number, max: number): number {
  return min + Math.floor(seededRandom(seed) * (max - min + 1));
}

// ─── Test Users ──────────────────────────────────────────────────────────────

export interface KzTestUser {
  label: string;
  keypair: Keypair;
  wallet: string;
  name: string;
  nameHash: string;
  role: Role;
  email: string;
}

function makeUser(label: string, name: string, role: Role): KzTestUser {
  const kp = deterministicKeypair(label);
  return {
    label,
    keypair: kp,
    wallet: kp.publicKey.toBase58(),
    name,
    nameHash: keccak256(name),
    role,
    email: `${label}@slide.kz`,
  };
}

export const KZ_ADMINS: KzTestUser[] = [
  makeUser("test_admin_1", "Nurlan Akhmetov", Role.Admin),
  makeUser("test_admin_2", "Dariga Suleimenova", Role.Admin),
  makeUser("test_admin_3", "Kasym Tokayev", Role.Admin),
  makeUser("test_admin_4", "Aliya Bekmuratova", Role.Admin),
  makeUser("test_admin_5", "Timur Kulibayev", Role.Admin),
];

export const KZ_NOTARIES: KzTestUser[] = [
  makeUser("test_notary_1", "Aigul Suleimenova", Role.Notary),
  makeUser("test_notary_2", "Bakytzhan Orazbekov", Role.Notary),
  makeUser("test_notary_3", "Gulnara Zhumabekova", Role.Notary),
  makeUser("test_notary_4", "Daniyar Altynbekov", Role.Notary),
  makeUser("test_notary_5", "Elena Kim", Role.Notary),
];

export const KZ_APPRAISERS: KzTestUser[] = [
  makeUser("test_appraiser_1", "Zhanna Mukhamedova", Role.Appraiser),
  makeUser("test_appraiser_2", "Kanat Amanzholov", Role.Appraiser),
  makeUser("test_appraiser_3", "Leila Ismailova", Role.Appraiser),
  makeUser("test_appraiser_4", "Murat Beisenbayev", Role.Appraiser),
  makeUser("test_appraiser_5", "Nurgul Tasbolatova", Role.Appraiser),
];

export const KZ_LAWYERS: KzTestUser[] = [
  makeUser("test_lawyer_1", "Olzhas Satpayev", Role.Lawyer),
  makeUser("test_lawyer_2", "Parida Kasymova", Role.Lawyer),
  makeUser("test_lawyer_3", "Rustem Akhmetov", Role.Lawyer),
  makeUser("test_lawyer_4", "Saule Zhakupova", Role.Lawyer),
  makeUser("test_lawyer_5", "Timur Dosymbekov", Role.Lawyer),
];

export const KZ_VERIFIERS: KzTestUser[] = [
  makeUser("test_verifier_1", "Farkhad Nurlanov", Role.Verifier),
  makeUser("test_verifier_2", "Gulmira Akhmetova", Role.Verifier),
  makeUser("test_verifier_3", "Sanzhar Kasymbekov", Role.Verifier),
  makeUser("test_verifier_4", "Ainura Zhumabayeva", Role.Verifier),
  makeUser("test_verifier_5", "Talgat Beissenov", Role.Verifier),
];

export const KZ_USERS: KzTestUser[] = [
  makeUser("test_user_1", "Aidyn Serikov", Role.Regular),
  makeUser("test_user_2", "Bota Kaliyeva", Role.Regular),
  makeUser("test_user_3", "Yerlan Zhanuzakov", Role.Regular),
  makeUser("test_user_4", "Dinara Musina", Role.Regular),
  makeUser("test_user_5", "Arman Sharipov", Role.Regular),
];

/** Primary admin — byluginnikita@gmail.com */
export const KZ_PRIMARY_ADMIN: KzTestUser = {
  ...makeUser("byluginnikita_admin", "Nikita Bylugin", Role.Admin),
  email: "byluginnikita@gmail.com",
};

export const KZ_ALL_USERS: KzTestUser[] = [
  KZ_PRIMARY_ADMIN,
  ...KZ_ADMINS,
  ...KZ_NOTARIES,
  ...KZ_APPRAISERS,
  ...KZ_LAWYERS,
  ...KZ_VERIFIERS,
  ...KZ_USERS,
];

// ─── Asset Helpers ───────────────────────────────────────────────────────────

function assetIdHex(label: string): string {
  return createHash("sha256").update(label).digest("hex").slice(0, 64);
}

function autoCharacteristics(label: string, desc: string): Record<string, string> {
  const chars: Record<string, string> = {};
  chars["location"] = "Kazakhstan";

  const cityMatch = label.match(/_(ALMATY|ASTANA|SHYMKENT|AKTAU|KARAGANDA|ATYRAU|KOSTANAY|AKTOBE|TURKESTAN|ILE_ALATAU|MANGYSTAU|PAVLODAR|SEMEY|TARAZ|URALSK|TALDYKORGAN)/);
  if (cityMatch) chars["city"] = cityMatch[1].charAt(0) + cityMatch[1].slice(1).toLowerCase().replace(/_/g, " ");

  const areaMatch = desc.match(/(\d+)\s*(?:m\u00b2|м\u00b2)/);
  if (areaMatch) chars["area_m2"] = areaMatch[1];

  const hectMatch = desc.match(/(\d+)\s*(?:ha|hectares|acres|га|соток|сотық)/i);
  if (hectMatch) chars["land_area"] = hectMatch[0];

  if (label.includes("APT")) chars["type"] = "apartment";
  else if (label.includes("HOUSE")) chars["type"] = "house";
  else if (label.includes("CAR")) chars["type"] = "vehicle";
  else if (label.includes("LAND")) chars["type"] = "land";
  else if (label.includes("COMM")) chars["type"] = "commercial";
  else if (label.includes("ART")) chars["type"] = "art";
  else if (label.includes("EQUIP")) chars["type"] = "equipment";
  else if (label.includes("IP")) chars["type"] = "intellectual_property";
  else if (label.includes("STARTUP")) chars["type"] = "startup";
  else if (label.includes("COMPANY")) chars["type"] = "company";
  else if (label.includes("TAXI")) chars["type"] = "taxi_fleet";
  else if (label.includes("DC")) chars["type"] = "data_center";
  else if (label.includes("INFRA")) chars["type"] = "infrastructure";
  else if (label.includes("HOTEL")) chars["type"] = "hospitality";
  else if (label.includes("AGRI")) chars["type"] = "agricultural";
  else if (label.includes("MINING")) chars["type"] = "mining";

  const vinMatch = desc.match(/VIN:\s*(\S+)/);
  if (vinMatch) chars["vin"] = vinMatch[1];

  const yearMatch = desc.match(/\b(20[12][0-9])\b/);
  if (yearMatch) chars["year"] = yearMatch[1];

  return chars;
}

function s3Url(id: string, doc: string): string {
  return `https://mock-s3.slide.kz/assets/${id}/${doc}`;
}

/** Map asset type label prefix to relevant photo search keywords. */
function photoKeywords(label: string): string {
  if (label.includes("APT")) return "apartment,interior";
  if (label.includes("HOUSE")) return "house,villa";
  if (label.includes("CAR")) return "luxury,car";
  if (label.includes("LAND")) return "land,field";
  if (label.includes("COMM")) return "office,building";
  if (label.includes("ART")) return "art,gallery";
  if (label.includes("EQUIP")) return "industrial,equipment";
  if (label.includes("IP")) return "technology,patent";
  if (label.includes("STARTUP")) return "startup,office";
  if (label.includes("COMPANY")) return "company,business";
  if (label.includes("TAXI")) return "taxi,fleet";
  if (label.includes("DC")) return "server,datacenter";
  if (label.includes("INFRA")) return "infrastructure,energy";
  if (label.includes("HOTEL")) return "hotel,resort";
  if (label.includes("AGRI")) return "farm,agriculture";
  if (label.includes("MINING")) return "mining,quarry";
  return "property,building";
}

function assetPhotos(label: string, count: number = 4): string[] {
  const kw = photoKeywords(label);
  return Array.from({ length: count }, (_, i) =>
    `https://loremflickr.com/800/600/${kw}?lock=${label.length * 100 + i}`,
  );
}

const now = new Date();

interface AssetDef {
  id: string;
  label: string;
  description: string;
  ownerIndex: number;
  status: AssetStatus;
  verificationThreshold: number;
  verificationCount: number;
  characteristics?: Record<string, string>;
  evaluationCount?: number;
  evaluationThreshold?: number;
  minimumPrice?: number;
  totalSupply?: number;
  fundingTarget?: number;
  lawyerIndex?: number;
}

// ─── Mock Irys/Arweave Documents ─────────────────────────────────────────────

/** Generate a deterministic 43-char base64url Irys transaction ID. */
function mockIrysTx(seed: string): string {
  const hash = createHash("sha256").update(seed).digest("base64url");
  return hash.slice(0, 43);
}

interface DocTemplate { key: string; name: string; mime: string; sizeMin: number; sizeMax: number }

const DOC_TEMPLATES: Record<string, DocTemplate[]> = {
  apartment: [
    { key: "doc_deed_0", name: "title_deed.pdf", mime: "application/pdf", sizeMin: 500_000, sizeMax: 3_000_000 },
    { key: "doc_floor_plan_0", name: "floor_plan.pdf", mime: "application/pdf", sizeMin: 200_000, sizeMax: 1_500_000 },
    { key: "doc_cadastral_0", name: "cadastral_extract.pdf", mime: "application/pdf", sizeMin: 300_000, sizeMax: 2_000_000 },
    { key: "photo_front_0", name: "photo_front.jpg", mime: "image/jpeg", sizeMin: 1_000_000, sizeMax: 5_000_000 },
    { key: "photo_interior_0", name: "photo_interior.jpg", mime: "image/jpeg", sizeMin: 800_000, sizeMax: 4_000_000 },
  ],
  house: [
    { key: "doc_deed_0", name: "title_deed.pdf", mime: "application/pdf", sizeMin: 500_000, sizeMax: 3_000_000 },
    { key: "doc_land_survey_0", name: "land_survey.pdf", mime: "application/pdf", sizeMin: 400_000, sizeMax: 2_500_000 },
    { key: "doc_utilities_0", name: "utilities_cert.pdf", mime: "application/pdf", sizeMin: 100_000, sizeMax: 500_000 },
    { key: "photo_front_0", name: "photo_front.jpg", mime: "image/jpeg", sizeMin: 1_000_000, sizeMax: 5_000_000 },
    { key: "photo_aerial_0", name: "photo_aerial.jpg", mime: "image/jpeg", sizeMin: 2_000_000, sizeMax: 8_000_000 },
  ],
  vehicle: [
    { key: "doc_passport_0", name: "vehicle_passport.pdf", mime: "application/pdf", sizeMin: 200_000, sizeMax: 1_000_000 },
    { key: "doc_insurance_0", name: "insurance_policy.pdf", mime: "application/pdf", sizeMin: 150_000, sizeMax: 800_000 },
    { key: "doc_vin_check_0", name: "vin_check_report.pdf", mime: "application/pdf", sizeMin: 100_000, sizeMax: 500_000 },
    { key: "photo_front_0", name: "photo_front.jpg", mime: "image/jpeg", sizeMin: 1_500_000, sizeMax: 6_000_000 },
    { key: "photo_side_0", name: "photo_side.jpg", mime: "image/jpeg", sizeMin: 1_200_000, sizeMax: 5_000_000 },
  ],
  land: [
    { key: "doc_cadastral_0", name: "cadastral_map.pdf", mime: "application/pdf", sizeMin: 500_000, sizeMax: 4_000_000 },
    { key: "doc_survey_0", name: "land_survey.pdf", mime: "application/pdf", sizeMin: 400_000, sizeMax: 3_000_000 },
    { key: "doc_ownership_0", name: "ownership_cert.pdf", mime: "application/pdf", sizeMin: 200_000, sizeMax: 1_000_000 },
    { key: "photo_aerial_0", name: "photo_aerial.jpg", mime: "image/jpeg", sizeMin: 2_000_000, sizeMax: 10_000_000 },
  ],
  commercial: [
    { key: "doc_lease_0", name: "commercial_lease.pdf", mime: "application/pdf", sizeMin: 300_000, sizeMax: 2_000_000 },
    { key: "doc_floor_plan_0", name: "floor_plan.pdf", mime: "application/pdf", sizeMin: 200_000, sizeMax: 1_500_000 },
    { key: "doc_fire_safety_0", name: "fire_safety_cert.pdf", mime: "application/pdf", sizeMin: 100_000, sizeMax: 600_000 },
    { key: "photo_exterior_0", name: "photo_exterior.jpg", mime: "image/jpeg", sizeMin: 1_500_000, sizeMax: 6_000_000 },
    { key: "photo_interior_0", name: "photo_interior.jpg", mime: "image/jpeg", sizeMin: 1_200_000, sizeMax: 5_000_000 },
  ],
  art: [
    { key: "doc_provenance_0", name: "provenance_cert.pdf", mime: "application/pdf", sizeMin: 200_000, sizeMax: 1_500_000 },
    { key: "doc_appraisal_0", name: "appraisal_report.pdf", mime: "application/pdf", sizeMin: 300_000, sizeMax: 2_000_000 },
    { key: "photo_front_0", name: "photo_front.jpg", mime: "image/jpeg", sizeMin: 2_000_000, sizeMax: 8_000_000 },
    { key: "photo_detail_0", name: "photo_detail.jpg", mime: "image/jpeg", sizeMin: 1_500_000, sizeMax: 6_000_000 },
  ],
  equipment: [
    { key: "doc_cert_0", name: "equipment_cert.pdf", mime: "application/pdf", sizeMin: 200_000, sizeMax: 1_200_000 },
    { key: "doc_maintenance_0", name: "maintenance_log.pdf", mime: "application/pdf", sizeMin: 150_000, sizeMax: 800_000 },
    { key: "doc_spec_0", name: "spec_sheet.pdf", mime: "application/pdf", sizeMin: 100_000, sizeMax: 600_000 },
    { key: "photo_front_0", name: "photo_front.jpg", mime: "image/jpeg", sizeMin: 1_000_000, sizeMax: 5_000_000 },
  ],
  intellectual_property: [
    { key: "doc_patent_0", name: "patent_cert.pdf", mime: "application/pdf", sizeMin: 300_000, sizeMax: 2_000_000 },
    { key: "doc_valuation_0", name: "valuation_report.pdf", mime: "application/pdf", sizeMin: 400_000, sizeMax: 3_000_000 },
    { key: "doc_spec_0", name: "technical_spec.pdf", mime: "application/pdf", sizeMin: 500_000, sizeMax: 5_000_000 },
  ],
  startup: [
    { key: "doc_incorporation_0", name: "incorporation_docs.pdf", mime: "application/pdf", sizeMin: 200_000, sizeMax: 1_500_000 },
    { key: "doc_pitch_0", name: "pitch_deck.pdf", mime: "application/pdf", sizeMin: 3_000_000, sizeMax: 15_000_000 },
    { key: "doc_financials_0", name: "financials_2025.pdf", mime: "application/pdf", sizeMin: 400_000, sizeMax: 3_000_000 },
    { key: "doc_cap_table_0", name: "cap_table.pdf", mime: "application/pdf", sizeMin: 100_000, sizeMax: 500_000 },
  ],
  company: [
    { key: "doc_registration_0", name: "registration_cert.pdf", mime: "application/pdf", sizeMin: 200_000, sizeMax: 1_000_000 },
    { key: "doc_audit_0", name: "audit_report.pdf", mime: "application/pdf", sizeMin: 500_000, sizeMax: 5_000_000 },
    { key: "doc_balance_0", name: "balance_sheet.pdf", mime: "application/pdf", sizeMin: 300_000, sizeMax: 2_000_000 },
    { key: "photo_office_0", name: "photo_office.jpg", mime: "image/jpeg", sizeMin: 1_000_000, sizeMax: 4_000_000 },
  ],
  taxi_fleet: [
    { key: "doc_registry_0", name: "fleet_registry.pdf", mime: "application/pdf", sizeMin: 200_000, sizeMax: 1_500_000 },
    { key: "doc_license_0", name: "transport_license.pdf", mime: "application/pdf", sizeMin: 100_000, sizeMax: 600_000 },
    { key: "doc_insurance_0", name: "fleet_insurance.pdf", mime: "application/pdf", sizeMin: 300_000, sizeMax: 2_000_000 },
    { key: "photo_fleet_0", name: "photo_fleet.jpg", mime: "image/jpeg", sizeMin: 2_000_000, sizeMax: 8_000_000 },
  ],
  data_center: [
    { key: "doc_facility_0", name: "facility_cert.pdf", mime: "application/pdf", sizeMin: 300_000, sizeMax: 2_000_000 },
    { key: "doc_power_audit_0", name: "power_audit.pdf", mime: "application/pdf", sizeMin: 400_000, sizeMax: 3_000_000 },
    { key: "doc_network_0", name: "network_diagram.pdf", mime: "application/pdf", sizeMin: 200_000, sizeMax: 1_500_000 },
    { key: "photo_server_room_0", name: "photo_server_room.jpg", mime: "image/jpeg", sizeMin: 2_000_000, sizeMax: 6_000_000 },
  ],
  infrastructure: [
    { key: "doc_engineering_0", name: "engineering_report.pdf", mime: "application/pdf", sizeMin: 1_000_000, sizeMax: 10_000_000 },
    { key: "doc_environmental_0", name: "environmental_impact.pdf", mime: "application/pdf", sizeMin: 500_000, sizeMax: 5_000_000 },
    { key: "doc_ppa_0", name: "ppa_contract.pdf", mime: "application/pdf", sizeMin: 300_000, sizeMax: 2_000_000 },
    { key: "photo_aerial_0", name: "photo_aerial.jpg", mime: "image/jpeg", sizeMin: 3_000_000, sizeMax: 12_000_000 },
  ],
  hospitality: [
    { key: "doc_license_0", name: "hotel_license.pdf", mime: "application/pdf", sizeMin: 200_000, sizeMax: 1_000_000 },
    { key: "doc_rating_0", name: "star_rating_cert.pdf", mime: "application/pdf", sizeMin: 100_000, sizeMax: 500_000 },
    { key: "doc_revenue_0", name: "revenue_report.pdf", mime: "application/pdf", sizeMin: 400_000, sizeMax: 3_000_000 },
    { key: "photo_exterior_0", name: "photo_exterior.jpg", mime: "image/jpeg", sizeMin: 2_000_000, sizeMax: 8_000_000 },
    { key: "photo_lobby_0", name: "photo_lobby.jpg", mime: "image/jpeg", sizeMin: 1_500_000, sizeMax: 6_000_000 },
  ],
  agricultural: [
    { key: "doc_land_registry_0", name: "land_registry.pdf", mime: "application/pdf", sizeMin: 300_000, sizeMax: 2_000_000 },
    { key: "doc_crop_report_0", name: "crop_report.pdf", mime: "application/pdf", sizeMin: 400_000, sizeMax: 3_000_000 },
    { key: "doc_irrigation_0", name: "irrigation_plan.pdf", mime: "application/pdf", sizeMin: 200_000, sizeMax: 1_500_000 },
    { key: "photo_aerial_0", name: "photo_aerial.jpg", mime: "image/jpeg", sizeMin: 3_000_000, sizeMax: 12_000_000 },
  ],
  mining: [
    { key: "doc_license_0", name: "mining_license.pdf", mime: "application/pdf", sizeMin: 500_000, sizeMax: 3_000_000 },
    { key: "doc_geological_0", name: "geological_survey.pdf", mime: "application/pdf", sizeMin: 1_000_000, sizeMax: 8_000_000 },
    { key: "doc_environmental_0", name: "environmental_permit.pdf", mime: "application/pdf", sizeMin: 400_000, sizeMax: 3_000_000 },
    { key: "photo_site_0", name: "photo_site.jpg", mime: "image/jpeg", sizeMin: 2_000_000, sizeMax: 8_000_000 },
  ],
};

/** Default docs for unknown asset types. */
const DEFAULT_DOCS: DocTemplate[] = [
  { key: "doc_ownership_0", name: "ownership_cert.pdf", mime: "application/pdf", sizeMin: 200_000, sizeMax: 1_500_000 },
  { key: "photo_front_0", name: "photo_front.jpg", mime: "image/jpeg", sizeMin: 1_000_000, sizeMax: 5_000_000 },
];

/** Real Irys devnet TX IDs (uploaded by scripts/irys-seed-upload.ts). Fallback to mock if not found. */
import { REAL_IRYS_TX } from "./irys-tx-ids";

function generateAssetDocuments(assetId: string, assetType: string): AssetDocument[] {
  const templates = DOC_TEMPLATES[assetType] ?? DEFAULT_DOCS;
  const realTxs = REAL_IRYS_TX[assetType] ?? {};
  return templates.map((t, i) => ({
    key: t.key,
    irysTx: realTxs[t.key] ?? mockIrysTx(`irys-${assetId}-${t.key}`),
    name: t.name,
    mime: t.mime,
    size: seededInt(assetId.charCodeAt(i % assetId.length) + i, t.sizeMin, t.sizeMax),
  }));
}

function makeAsset(def: AssetDef): Asset {
  const owner = KZ_USERS[def.ownerIndex % KZ_USERS.length];
  const isPostVerified = ![AssetStatus.PendingVerification, AssetStatus.NotaryPreCheck].includes(def.status);
  const isPostEvaluation = ![AssetStatus.PendingVerification, AssetStatus.NotaryPreCheck, AssetStatus.Verified, AssetStatus.PendingEvaluation].includes(def.status);
  const isPostFunding = ![AssetStatus.PendingVerification, AssetStatus.NotaryPreCheck, AssetStatus.Verified, AssetStatus.PendingEvaluation, AssetStatus.Evaluated, AssetStatus.Funding].includes(def.status);

  const lawyer = def.lawyerIndex !== undefined ? KZ_LAWYERS[def.lawyerIndex % KZ_LAWYERS.length] : undefined;
  const vaultId = isPostEvaluation ? `vault-${def.id.slice(0, 16)}` : undefined;
  const mintId = isPostEvaluation ? `mint-${def.id.slice(0, 16)}` : undefined;

  return {
    definitionId: def.id,
    assetId: def.id,
    description: def.description,
    currentOwner: owner.wallet,
    originalOwner: owner.wallet,
    status: def.status,
    publicationStatus: PublicationStatus.Published,
    verificationCount: def.verificationCount,
    verificationThreshold: def.verificationThreshold,
    photos: assetPhotos(def.label),
    characteristics: def.characteristics ?? autoCharacteristics(def.label, def.description),
    documents: generateAssetDocuments(def.id, (def.characteristics ?? autoCharacteristics(def.label, def.description))["type"] ?? ""),
    createdAt: new Date(now.getTime() - seededInt(def.label.length, 5, 90) * DAY),
    updatedAt: now,
    evaluationCount: isPostVerified ? (def.evaluationCount ?? 3) : undefined,
    evaluationThreshold: isPostVerified ? (def.evaluationThreshold ?? 3) : undefined,
    minimumPrice: isPostEvaluation ? (def.minimumPrice ?? 50_000_000) : undefined,
    vault: isPostEvaluation ? vaultId : null,
    fractionMint: isPostEvaluation ? mintId : null,
    totalSupply: isPostEvaluation ? (def.totalSupply ?? 10_000) : undefined,
    minFractionHolders: isPostEvaluation ? 5 : undefined,
    fundingTarget: isPostEvaluation ? (def.fundingTarget ?? 100_000_000) : undefined,
    lawyer: isPostFunding && lawyer ? lawyer.wallet : null,
    legalDeadline: isPostFunding ? new Date(now.getTime() + 30 * DAY) : null,
    spvDocumentHash: [AssetStatus.LegallyBound, AssetStatus.NotaryPostCheck, AssetStatus.Fractionalized, AssetStatus.LockedInContract].includes(def.status)
      ? keccak256(`spv-doc-${def.id}`) : null,
  };
}

// ─── 200 Assets ──────────────────────────────────────────────────────────────

// --- Original 50 (hardcoded, preserved for backward compat) ---
const HARDCODED_DEFS: AssetDef[] = [
  // ── pending_verification (5) — EN/RU/KZ mix ──
  { id: assetIdHex("KZ_APT_ALMATY_01"), label: "KZ_APT_ALMATY_01", description: `3-комнатная квартира, 95 м², Алматы, Бостандык, ул. Абая 150. ${s3Url("KZ_APT_ALMATY_01", "title-deed.pdf")}`, ownerIndex: 0, status: AssetStatus.PendingVerification, verificationThreshold: 2, verificationCount: 0 },
  { id: assetIdHex("KZ_APT_ASTANA_01"), label: "KZ_APT_ASTANA_01", description: `2-bedroom apartment, 68 m², Astana, Yesil district, Expo City RC. ${s3Url("KZ_APT_ASTANA_01", "title-deed.pdf")}`, ownerIndex: 1, status: AssetStatus.PendingVerification, verificationThreshold: 2, verificationCount: 0 },
  { id: assetIdHex("KZ_CAR_ALMATY_01"), label: "KZ_CAR_ALMATY_01", description: `Toyota Land Cruiser 300, 2023, ақ түс, VIN: JTMHV05J504123456. ${s3Url("KZ_CAR_ALMATY_01", "vehicle-passport.pdf")}`, ownerIndex: 2, status: AssetStatus.PendingVerification, verificationThreshold: 2, verificationCount: 0 },
  { id: assetIdHex("KZ_LAND_ALMATY_01"), label: "KZ_LAND_ALMATY_01", description: `Земельный участок, 12 соток, Алматинская обл., Талгарский район. ${s3Url("KZ_LAND_ALMATY_01", "cadastral.pdf")}`, ownerIndex: 3, status: AssetStatus.PendingVerification, verificationThreshold: 2, verificationCount: 0 },
  { id: assetIdHex("KZ_EQUIP_ATYRAU_01"), label: "KZ_EQUIP_ATYRAU_01", description: `Drilling rig ZJ-40, serial AT-2024-001, Atyrau oil base. ${s3Url("KZ_EQUIP_ATYRAU_01", "equipment-cert.pdf")}`, ownerIndex: 4, status: AssetStatus.PendingVerification, verificationThreshold: 2, verificationCount: 0 },

  // ── notary_pre_check (4) ──
  { id: assetIdHex("KZ_APT_SHYMKENT_01"), label: "KZ_APT_SHYMKENT_01", description: `4-бөлмелі пәтер, 140 м², Шымкент, орталық, Тәуке хан көш. 10. ${s3Url("KZ_APT_SHYMKENT_01", "title-deed.pdf")}`, ownerIndex: 0, status: AssetStatus.NotaryPreCheck, verificationThreshold: 2, verificationCount: 2 },
  { id: assetIdHex("KZ_HOUSE_ALMATY_01"), label: "KZ_HOUSE_ALMATY_01", description: `Частный дом, 250 м², Алматы, Медеу район, пос. Горный Гигант. ${s3Url("KZ_HOUSE_ALMATY_01", "title-deed.pdf")}`, ownerIndex: 1, status: AssetStatus.NotaryPreCheck, verificationThreshold: 2, verificationCount: 2 },
  { id: assetIdHex("KZ_CAR_ASTANA_01"), label: "KZ_CAR_ASTANA_01", description: `Lexus LX 600, 2024, black, VIN: JTJHY7AX5R5012345. ${s3Url("KZ_CAR_ASTANA_01", "vehicle-passport.pdf")}`, ownerIndex: 2, status: AssetStatus.NotaryPreCheck, verificationThreshold: 2, verificationCount: 2 },
  { id: assetIdHex("KZ_COMM_ALMATY_01"), label: "KZ_COMM_ALMATY_01", description: `Кеңсе алаңы, 200 м², Алматы, Алмалы ауданы, Нұрлы Тау БО. ${s3Url("KZ_COMM_ALMATY_01", "commercial-lease.pdf")}`, ownerIndex: 3, status: AssetStatus.NotaryPreCheck, verificationThreshold: 2, verificationCount: 2 },

  // ── verified (5) ──
  { id: assetIdHex("KZ_APT_ALMATY_02"), label: "KZ_APT_ALMATY_02", description: `5-комнатный пентхаус, 220 м², Алматы, Медеу, ЖК Esentai Park. ${s3Url("KZ_APT_ALMATY_02", "title-deed.pdf")}`, ownerIndex: 0, status: AssetStatus.Verified, verificationThreshold: 2, verificationCount: 2, minimumPrice: 350_000_000 },
  { id: assetIdHex("KZ_HOUSE_ASTANA_01"), label: "KZ_HOUSE_ASTANA_01", description: `Cottage, 380 m², Astana, suburb, Green Village KP. ${s3Url("KZ_HOUSE_ASTANA_01", "title-deed.pdf")}`, ownerIndex: 1, status: AssetStatus.Verified, verificationThreshold: 2, verificationCount: 2, minimumPrice: 180_000_000 },
  { id: assetIdHex("KZ_ART_ALMATY_01"), label: "KZ_ART_ALMATY_01", description: `«Дала батысы» — Әбілхан Қастеев, кенепте май, 120x80 см. ${s3Url("KZ_ART_ALMATY_01", "provenance.pdf")}`, ownerIndex: 2, status: AssetStatus.Verified, verificationThreshold: 3, verificationCount: 3, minimumPrice: 75_000_000 },
  { id: assetIdHex("KZ_LAND_TURKESTAN_01"), label: "KZ_LAND_TURKESTAN_01", description: `Жер учаскесі, 50 сотық, Түркістан облысы, Шымкент жақын, тұрғын. ${s3Url("KZ_LAND_TURKESTAN_01", "cadastral.pdf")}`, ownerIndex: 3, status: AssetStatus.Verified, verificationThreshold: 2, verificationCount: 2, minimumPrice: 25_000_000 },
  { id: assetIdHex("KZ_CAR_KARAGANDA_01"), label: "KZ_CAR_KARAGANDA_01", description: `Mercedes-Benz GLS 450, 2023, серебристый, VIN: WDC1670461B123456. ${s3Url("KZ_CAR_KARAGANDA_01", "vehicle-passport.pdf")}`, ownerIndex: 4, status: AssetStatus.Verified, verificationThreshold: 2, verificationCount: 2, minimumPrice: 55_000_000 },

  // ── pending_evaluation (4) ──
  { id: assetIdHex("KZ_APT_AKTAU_01"), label: "KZ_APT_AKTAU_01", description: `3-бөлмелі пәтер, 110 м², Ақтау, 14 шағынаудан, теңіз көрінісі. ${s3Url("KZ_APT_AKTAU_01", "title-deed.pdf")}`, ownerIndex: 0, status: AssetStatus.PendingEvaluation, verificationThreshold: 2, verificationCount: 2 },
  { id: assetIdHex("KZ_COMM_ASTANA_01"), label: "KZ_COMM_ASTANA_01", description: `Торговая площадь, 500 м², Астана, ТРЦ Хан Шатыр, 2 этаж. ${s3Url("KZ_COMM_ASTANA_01", "commercial-lease.pdf")}`, ownerIndex: 1, status: AssetStatus.PendingEvaluation, verificationThreshold: 2, verificationCount: 2 },
  { id: assetIdHex("KZ_EQUIP_KARAGANDA_01"), label: "KZ_EQUIP_KARAGANDA_01", description: `Mining excavator CAT 390F, 2022, Karaganda mine. ${s3Url("KZ_EQUIP_KARAGANDA_01", "equipment-cert.pdf")}`, ownerIndex: 2, status: AssetStatus.PendingEvaluation, verificationThreshold: 2, verificationCount: 2 },
  { id: assetIdHex("KZ_IP_ASTANA_01"), label: "KZ_IP_ASTANA_01", description: `Патент KZ-2024-0451 — IoT құбыр жүйесін бақылау, Astana Hub. ${s3Url("KZ_IP_ASTANA_01", "patent.pdf")}`, ownerIndex: 3, status: AssetStatus.PendingEvaluation, verificationThreshold: 2, verificationCount: 2 },

  // ── evaluated (4) ──
  { id: assetIdHex("KZ_APT_ALMATY_03"), label: "KZ_APT_ALMATY_03", description: `Студия, 45 м², Алматы, Ауэзов район, ЖК Алтын Булак. ${s3Url("KZ_APT_ALMATY_03", "title-deed.pdf")}`, ownerIndex: 4, status: AssetStatus.Evaluated, verificationThreshold: 2, verificationCount: 2, minimumPrice: 22_000_000 },
  { id: assetIdHex("KZ_LAND_MANGYSTAU_01"), label: "KZ_LAND_MANGYSTAU_01", description: `Land plot, 1 ha, Mangystau Oblast, Caspian coast, tourism. ${s3Url("KZ_LAND_MANGYSTAU_01", "cadastral.pdf")}`, ownerIndex: 0, status: AssetStatus.Evaluated, verificationThreshold: 2, verificationCount: 2, minimumPrice: 40_000_000 },
  { id: assetIdHex("KZ_ART_ASTANA_01"), label: "KZ_ART_ASTANA_01", description: `Скульптура «Көшпенді» — қола, биіктігі 1.5 м, заманауи өнер. ${s3Url("KZ_ART_ASTANA_01", "provenance.pdf")}`, ownerIndex: 1, status: AssetStatus.Evaluated, verificationThreshold: 2, verificationCount: 2, minimumPrice: 15_000_000 },
  { id: assetIdHex("KZ_HOUSE_SHYMKENT_01"), label: "KZ_HOUSE_SHYMKENT_01", description: `Жеке үй, 180 м², Шымкент, Абай ауданы, коттедж кенті. ${s3Url("KZ_HOUSE_SHYMKENT_01", "title-deed.pdf")}`, ownerIndex: 2, status: AssetStatus.Evaluated, verificationThreshold: 2, verificationCount: 2, minimumPrice: 65_000_000 },

  // ── funding (4) — RU/EN/KZ mix ──
  { id: assetIdHex("KZ_APT_ALMATY_04"), label: "KZ_APT_ALMATY_04", description: `4-комнатная квартира, 170 м², Алматы, Наурызбай район, ЖК Green Park. ${s3Url("KZ_APT_ALMATY_04", "title-deed.pdf")}`, ownerIndex: 3, status: AssetStatus.Funding, verificationThreshold: 2, verificationCount: 2, minimumPrice: 95_000_000, totalSupply: 10_000, fundingTarget: 95_000_000 },
  { id: assetIdHex("KZ_COMM_ALMATY_02"), label: "KZ_COMM_ALMATY_02", description: `Мейрамхана жабдықтарымен, 350 м², Алматы, Алмалы ауданы, Достық д. 89. ${s3Url("KZ_COMM_ALMATY_02", "commercial-lease.pdf")}`, ownerIndex: 4, status: AssetStatus.Funding, verificationThreshold: 2, verificationCount: 2, minimumPrice: 120_000_000, totalSupply: 12_000, fundingTarget: 120_000_000 },
  { id: assetIdHex("KZ_CAR_ALMATY_02"), label: "KZ_CAR_ALMATY_02", description: `Porsche Cayenne Turbo GT, 2024, blue, VIN: WP1ZZZ9YZPDA12345. ${s3Url("KZ_CAR_ALMATY_02", "vehicle-passport.pdf")}`, ownerIndex: 0, status: AssetStatus.Funding, verificationThreshold: 2, verificationCount: 2, minimumPrice: 85_000_000, totalSupply: 8_500, fundingTarget: 85_000_000 },
  { id: assetIdHex("KZ_EQUIP_ATYRAU_02"), label: "KZ_EQUIP_ATYRAU_02", description: `Нефтеперерабатывающий модуль CDU-2024, Атырау НПЗ. ${s3Url("KZ_EQUIP_ATYRAU_02", "equipment-cert.pdf")}`, ownerIndex: 1, status: AssetStatus.Funding, verificationThreshold: 2, verificationCount: 2, minimumPrice: 500_000_000, totalSupply: 50_000, fundingTarget: 500_000_000 },

  // ── in_legal_pool (3) ──
  { id: assetIdHex("KZ_APT_ASTANA_02"), label: "KZ_APT_ASTANA_02", description: `Лофт, 85 м², Астана, Сарыарка район, ЖК Highvill. ${s3Url("KZ_APT_ASTANA_02", "title-deed.pdf")}`, ownerIndex: 2, status: AssetStatus.InLegalPool, verificationThreshold: 2, verificationCount: 2, minimumPrice: 48_000_000, totalSupply: 4_800, fundingTarget: 48_000_000 },
  { id: assetIdHex("KZ_LAND_ALMATY_02"), label: "KZ_LAND_ALMATY_02", description: `Жер учаскесі, 25 сотық, Алматы обл., Қаскелең, тұрғын үй. ${s3Url("KZ_LAND_ALMATY_02", "cadastral.pdf")}`, ownerIndex: 3, status: AssetStatus.InLegalPool, verificationThreshold: 2, verificationCount: 2, minimumPrice: 18_000_000, totalSupply: 1_800, fundingTarget: 18_000_000 },
  { id: assetIdHex("KZ_ART_ALMATY_02"), label: "KZ_ART_ALMATY_02", description: `Зергерлік бұйымдар коллекциясы — 750 алтын, гауһар тастар, 12 зат. ${s3Url("KZ_ART_ALMATY_02", "gia-cert.pdf")}`, ownerIndex: 4, status: AssetStatus.InLegalPool, verificationThreshold: 2, verificationCount: 2, minimumPrice: 30_000_000, totalSupply: 3_000, fundingTarget: 30_000_000 },

  // ── legal_processing (3) ──
  { id: assetIdHex("KZ_HOUSE_ALMATY_02"), label: "KZ_HOUSE_ALMATY_02", description: `Таунхаус, 200 м², Алматы, Бостандык район, КП Жулдыз. ${s3Url("KZ_HOUSE_ALMATY_02", "title-deed.pdf")}`, ownerIndex: 0, status: AssetStatus.LegalProcessing, verificationThreshold: 2, verificationCount: 2, minimumPrice: 110_000_000, totalSupply: 11_000, fundingTarget: 110_000_000, lawyerIndex: 0 },
  { id: assetIdHex("KZ_COMM_SHYMKENT_01"), label: "KZ_COMM_SHYMKENT_01", description: `Қойма, 1500 м², Шымкент, Өндіріс өнеркәсіптік аймағы. ${s3Url("KZ_COMM_SHYMKENT_01", "commercial-lease.pdf")}`, ownerIndex: 1, status: AssetStatus.LegalProcessing, verificationThreshold: 2, verificationCount: 2, minimumPrice: 75_000_000, totalSupply: 7_500, fundingTarget: 75_000_000, lawyerIndex: 1 },
  { id: assetIdHex("KZ_IP_ALMATY_01"), label: "KZ_IP_ALMATY_01", description: `Патент KZ-2023-1192 — AI система предиктивного обслуживания. ${s3Url("KZ_IP_ALMATY_01", "patent.pdf")}`, ownerIndex: 2, status: AssetStatus.LegalProcessing, verificationThreshold: 2, verificationCount: 2, minimumPrice: 20_000_000, totalSupply: 2_000, fundingTarget: 20_000_000, lawyerIndex: 2 },

  // ── legally_bound (3) ──
  { id: assetIdHex("KZ_APT_ALMATY_05"), label: "KZ_APT_ALMATY_05", description: `2-бөлмелі пәтер, 75 м², Алматы, Алмалы ауданы, Жібек жолы 50. ${s3Url("KZ_APT_ALMATY_05", "title-deed.pdf")}`, ownerIndex: 3, status: AssetStatus.LegallyBound, verificationThreshold: 2, verificationCount: 2, minimumPrice: 38_000_000, totalSupply: 3_800, fundingTarget: 38_000_000, lawyerIndex: 3 },
  { id: assetIdHex("KZ_LAND_ASTANA_01"), label: "KZ_LAND_ASTANA_01", description: `Земельный участок, 100 соток, Астана, район Нура, коммерческое. ${s3Url("KZ_LAND_ASTANA_01", "cadastral.pdf")}`, ownerIndex: 4, status: AssetStatus.LegallyBound, verificationThreshold: 2, verificationCount: 2, minimumPrice: 60_000_000, totalSupply: 6_000, fundingTarget: 60_000_000, lawyerIndex: 4 },
  { id: assetIdHex("KZ_CAR_SHYMKENT_01"), label: "KZ_CAR_SHYMKENT_01", description: `BMW X7 M60i, 2024, жасыл, VIN: 5UXCW8C02R9T12345. ${s3Url("KZ_CAR_SHYMKENT_01", "vehicle-passport.pdf")}`, ownerIndex: 0, status: AssetStatus.LegallyBound, verificationThreshold: 2, verificationCount: 2, minimumPrice: 62_000_000, totalSupply: 6_200, fundingTarget: 62_000_000, lawyerIndex: 0 },

  // ── notary_post_check (3) ──
  { id: assetIdHex("KZ_COMM_ASTANA_02"), label: "KZ_COMM_ASTANA_02", description: `Бизнес-орталық, 3000 м², Астана, Алматы ауданы, Мәңгілік Ел д. 55. ${s3Url("KZ_COMM_ASTANA_02", "commercial-lease.pdf")}`, ownerIndex: 1, status: AssetStatus.NotaryPostCheck, verificationThreshold: 2, verificationCount: 2, minimumPrice: 800_000_000, totalSupply: 80_000, fundingTarget: 800_000_000, lawyerIndex: 1 },
  { id: assetIdHex("KZ_HOUSE_KARAGANDA_01"), label: "KZ_HOUSE_KARAGANDA_01", description: `Коттедж, 300 м², Караганда, пос. Солнечный, 15 соток. ${s3Url("KZ_HOUSE_KARAGANDA_01", "title-deed.pdf")}`, ownerIndex: 2, status: AssetStatus.NotaryPostCheck, verificationThreshold: 2, verificationCount: 2, minimumPrice: 90_000_000, totalSupply: 9_000, fundingTarget: 90_000_000, lawyerIndex: 2 },
  { id: assetIdHex("KZ_EQUIP_KOSTANAY_01"), label: "KZ_EQUIP_KOSTANAY_01", description: `Астық жинайтын комбайн CLAAS Lexion 8900, 2023, Қостанай облысы. ${s3Url("KZ_EQUIP_KOSTANAY_01", "equipment-cert.pdf")}`, ownerIndex: 3, status: AssetStatus.NotaryPostCheck, verificationThreshold: 2, verificationCount: 2, minimumPrice: 150_000_000, totalSupply: 15_000, fundingTarget: 150_000_000, lawyerIndex: 3 },

  // ── fractionalized (4) ──
  { id: assetIdHex("KZ_APT_ALMATY_06"), label: "KZ_APT_ALMATY_06", description: `Элиталық пәтер, 300 м², Алматы, Медеу ауданы, Ritz-Carlton Residences. ${s3Url("KZ_APT_ALMATY_06", "title-deed.pdf")}`, ownerIndex: 4, status: AssetStatus.Fractionalized, verificationThreshold: 2, verificationCount: 2, minimumPrice: 500_000_000, totalSupply: 50_000, fundingTarget: 500_000_000, lawyerIndex: 4 },
  { id: assetIdHex("KZ_COMM_ALMATY_03"), label: "KZ_COMM_ALMATY_03", description: `Сауда орталығы «Almaly Mall», 8000 м², Алматы, Жетысу ауданы. ${s3Url("KZ_COMM_ALMATY_03", "commercial-lease.pdf")}`, ownerIndex: 0, status: AssetStatus.Fractionalized, verificationThreshold: 2, verificationCount: 2, minimumPrice: 1_200_000_000, totalSupply: 120_000, fundingTarget: 1_200_000_000, lawyerIndex: 0 },
  { id: assetIdHex("KZ_LAND_ILE_ALATAU_01"), label: "KZ_LAND_ILE_ALATAU_01", description: `Земельный участок, 5 га, Алматинская обл., предгорья Иле-Алатау, рекреация. ${s3Url("KZ_LAND_ILE_ALATAU_01", "cadastral.pdf")}`, ownerIndex: 1, status: AssetStatus.Fractionalized, verificationThreshold: 2, verificationCount: 2, minimumPrice: 200_000_000, totalSupply: 20_000, fundingTarget: 200_000_000, lawyerIndex: 1 },
  { id: assetIdHex("KZ_ART_ALMATY_03"), label: "KZ_ART_ALMATY_03", description: `Қазақстан заманауи өнер коллекциясы — 25 жұмыс, KULANSHI Gallery. ${s3Url("KZ_ART_ALMATY_03", "provenance.pdf")}`, ownerIndex: 2, status: AssetStatus.Fractionalized, verificationThreshold: 3, verificationCount: 3, minimumPrice: 45_000_000, totalSupply: 4_500, fundingTarget: 45_000_000, lawyerIndex: 2 },

  // ── dissolved (3) ──
  { id: assetIdHex("KZ_APT_KARAGANDA_01"), label: "KZ_APT_KARAGANDA_01", description: `1-комнатная квартира, 38 м², Караганда, Октябрьский район, мкр Степной. ${s3Url("KZ_APT_KARAGANDA_01", "title-deed.pdf")}`, ownerIndex: 3, status: AssetStatus.Dissolved, verificationThreshold: 2, verificationCount: 2, minimumPrice: 8_000_000, totalSupply: 800, fundingTarget: 8_000_000 },
  { id: assetIdHex("KZ_CAR_AKTAU_01"), label: "KZ_CAR_AKTAU_01", description: `Range Rover Sport, 2022, сұр, VIN: SALWA2BK5NA123456. ${s3Url("KZ_CAR_AKTAU_01", "vehicle-passport.pdf")}`, ownerIndex: 4, status: AssetStatus.Dissolved, verificationThreshold: 2, verificationCount: 2, minimumPrice: 42_000_000, totalSupply: 4_200, fundingTarget: 42_000_000 },
  { id: assetIdHex("KZ_EQUIP_ALMATY_01"), label: "KZ_EQUIP_ALMATY_01", description: `Серверное оборудование — 3 стойки Dell PowerEdge, дата-центр QazCloud Алматы. ${s3Url("KZ_EQUIP_ALMATY_01", "equipment-cert.pdf")}`, ownerIndex: 0, status: AssetStatus.Dissolved, verificationThreshold: 2, verificationCount: 2, minimumPrice: 18_000_000, totalSupply: 1_800, fundingTarget: 18_000_000 },

  // ── cancelled (2) ──
  { id: assetIdHex("KZ_LAND_AKTOBE_01"), label: "KZ_LAND_AKTOBE_01", description: `Жер учаскесі, 2 га, Ақтөбе облысы, өнеркәсіптік мақсат. ${s3Url("KZ_LAND_AKTOBE_01", "cadastral.pdf")}`, ownerIndex: 1, status: AssetStatus.Cancelled, verificationThreshold: 2, verificationCount: 0 },
  { id: assetIdHex("KZ_IP_ASTANA_02"), label: "KZ_IP_ASTANA_02", description: `Патент KZ-2024-0890 — Блокчейн жүк бақылау жүйесі. ${s3Url("KZ_IP_ASTANA_02", "patent.pdf")}`, ownerIndex: 2, status: AssetStatus.Cancelled, verificationThreshold: 2, verificationCount: 1 },

  // ── locked_in_contract (3) ──
  { id: assetIdHex("KZ_APT_ALMATY_07"), label: "KZ_APT_ALMATY_07", description: `3-комнатная квартира, 105 м², Алматы, Алмалы район, ЖК Столичный. ${s3Url("KZ_APT_ALMATY_07", "title-deed.pdf")}`, ownerIndex: 3, status: AssetStatus.LockedInContract, verificationThreshold: 2, verificationCount: 2, minimumPrice: 55_000_000, totalSupply: 5_500, fundingTarget: 55_000_000, lawyerIndex: 3 },
  { id: assetIdHex("KZ_HOUSE_AKTAU_01"), label: "KZ_HOUSE_AKTAU_01", description: `Каспий жағасындағы вилла, 400 м², Ақтау, Кендірлі кенті. ${s3Url("KZ_HOUSE_AKTAU_01", "title-deed.pdf")}`, ownerIndex: 4, status: AssetStatus.LockedInContract, verificationThreshold: 2, verificationCount: 2, minimumPrice: 250_000_000, totalSupply: 25_000, fundingTarget: 250_000_000, lawyerIndex: 4 },
  { id: assetIdHex("KZ_COMM_KARAGANDA_01"), label: "KZ_COMM_KARAGANDA_01", description: `Автосалон с СТО, 2000 м², Караганда, пр. Бухар-Жырау 60. ${s3Url("KZ_COMM_KARAGANDA_01", "commercial-lease.pdf")}`, ownerIndex: 0, status: AssetStatus.LockedInContract, verificationThreshold: 2, verificationCount: 2, minimumPrice: 180_000_000, totalSupply: 18_000, fundingTarget: 180_000_000, lawyerIndex: 0 },
];

// --- Generated 150 assets (diverse types) ---

interface AssetTemplate {
  prefix: string;
  desc: string;
  priceMin: number;
  priceMax: number;
  supplyMin: number;
  supplyMax: number;
}

const TEMPLATES: AssetTemplate[] = [
  // Startups — EN
  { prefix: "KZ_STARTUP_ASTANA", desc: "Fintech startup PayQaz, Series A, 50 employees, Astana Hub", priceMin: 100_000_000, priceMax: 500_000_000, supplyMin: 10_000, supplyMax: 50_000 },
  { prefix: "KZ_STARTUP_ALMATY", desc: "EdTech platform BilimAI, pre-seed, machine learning tutoring", priceMin: 30_000_000, priceMax: 150_000_000, supplyMin: 3_000, supplyMax: 15_000 },
  // Startups — RU
  { prefix: "KZ_STARTUP_ASTANA_02", desc: "AgriTech стартап DalaBot, раунд B, мониторинг урожая дронами", priceMin: 200_000_000, priceMax: 800_000_000, supplyMin: 20_000, supplyMax: 80_000 },
  { prefix: "KZ_STARTUP_ALMATY_02", desc: "HealthTech стартап MedQaz, телемедицина, 200 тыс. пользователей", priceMin: 150_000_000, priceMax: 600_000_000, supplyMin: 15_000, supplyMax: 60_000 },
  // Startups — KZ
  { prefix: "KZ_STARTUP_SHYMKENT", desc: "LogiTech стартап JolPay, соңғы милдік жеткізу оңтайландыру", priceMin: 50_000_000, priceMax: 200_000_000, supplyMin: 5_000, supplyMax: 20_000 },
  // Companies — EN
  { prefix: "KZ_COMPANY_ALMATY", desc: "Logistics company TransKaz LLC, 120 trucks, nationwide network", priceMin: 500_000_000, priceMax: 2_000_000_000, supplyMin: 50_000, supplyMax: 200_000 },
  { prefix: "KZ_COMPANY_ASTANA", desc: "Construction company AstanaBuild, high-rise residential projects", priceMin: 800_000_000, priceMax: 3_000_000_000, supplyMin: 80_000, supplyMax: 300_000 },
  // Companies — RU
  { prefix: "KZ_COMPANY_ATYRAU", desc: "Нефтесервисная компания CaspianTech, обслуживание трубопроводов, 500 сотрудников", priceMin: 1_000_000_000, priceMax: 5_000_000_000, supplyMin: 100_000, supplyMax: 500_000 },
  { prefix: "KZ_COMPANY_KARAGANDA", desc: "Молочный завод KaragandaFood, экспортная лицензия, сыр и масло", priceMin: 300_000_000, priceMax: 1_200_000_000, supplyMin: 30_000, supplyMax: 120_000 },
  // Companies — KZ
  { prefix: "KZ_COMPANY_KOSTANAY", desc: "Астық сауда компаниясы ZernoKaz, 50 мың тонна қойма сыйымдылығы", priceMin: 400_000_000, priceMax: 1_500_000_000, supplyMin: 40_000, supplyMax: 150_000 },
  // Taxi fleets — mixed
  { prefix: "KZ_TAXI_ALMATY", desc: "Таксопарк AlmaRide, 350 автомобилей, партнёр Яндекс, Алматы", priceMin: 200_000_000, priceMax: 800_000_000, supplyMin: 20_000, supplyMax: 80_000 },
  { prefix: "KZ_TAXI_ASTANA", desc: "Premium taxi service AstanaLux, 80 Mercedes fleet, corporate clients", priceMin: 150_000_000, priceMax: 500_000_000, supplyMin: 15_000, supplyMax: 50_000 },
  { prefix: "KZ_TAXI_SHYMKENT", desc: "Такси кооперативі ShymTaxi, 200 көлік, InDrive серіктесі", priceMin: 100_000_000, priceMax: 400_000_000, supplyMin: 10_000, supplyMax: 40_000 },
  // Data centers — EN
  { prefix: "KZ_DC_ASTANA", desc: "Tier III data center, 500 racks, 10MW, Astana IT Park", priceMin: 2_000_000_000, priceMax: 8_000_000_000, supplyMin: 200_000, supplyMax: 800_000 },
  // Data centers — RU
  { prefix: "KZ_DC_ALMATY", desc: "Дата-центр QazCloud, 200 стоек, резервное питание, Алматы", priceMin: 800_000_000, priceMax: 3_000_000_000, supplyMin: 80_000, supplyMax: 300_000 },
  // Data centers — KZ
  { prefix: "KZ_DC_KARAGANDA", desc: "Шеткі есептеу орталығы, 50 стеллаж, тау-кен аймағы байланыс хабы", priceMin: 300_000_000, priceMax: 1_000_000_000, supplyMin: 30_000, supplyMax: 100_000 },
  // Infrastructure — EN
  { prefix: "KZ_INFRA_ALMATY", desc: "Solar power plant, 25MW, Almaty Oblast, PPA with KEGOC", priceMin: 3_000_000_000, priceMax: 10_000_000_000, supplyMin: 300_000, supplyMax: 1_000_000 },
  { prefix: "KZ_INFRA_ASTANA", desc: "Wind farm, 15 turbines, 50MW capacity, Astana steppe", priceMin: 5_000_000_000, priceMax: 15_000_000_000, supplyMin: 500_000, supplyMax: 1_500_000 },
  // Infrastructure — RU
  { prefix: "KZ_INFRA_ATYRAU", desc: "СПГ-терминал, Каспийский порт, 100 тыс. тонн, экспортный объект", priceMin: 10_000_000_000, priceMax: 30_000_000_000, supplyMin: 1_000_000, supplyMax: 3_000_000 },
  { prefix: "KZ_INFRA_AKTAU", desc: "Опреснительная установка, 50 тыс. м³/сут, обработка морской воды", priceMin: 2_000_000_000, priceMax: 8_000_000_000, supplyMin: 200_000, supplyMax: 800_000 },
  // Hotels — EN
  { prefix: "KZ_HOTEL_ALMATY", desc: "Boutique hotel, 45 rooms, Almaty, Medeu district, ski resort area", priceMin: 400_000_000, priceMax: 1_500_000_000, supplyMin: 40_000, supplyMax: 150_000 },
  // Hotels — RU
  { prefix: "KZ_HOTEL_ASTANA", desc: "Бизнес-отель, 120 номеров, Астана, район EXPO, конференц-центр", priceMin: 800_000_000, priceMax: 3_000_000_000, supplyMin: 80_000, supplyMax: 300_000 },
  // Hotels — KZ
  { prefix: "KZ_HOTEL_AKTAU", desc: "Жағажай курорты, 80 бөлме, Ақтау, Каспий жағасы, бәрі қосылған", priceMin: 600_000_000, priceMax: 2_000_000_000, supplyMin: 60_000, supplyMax: 200_000 },
  { prefix: "KZ_HOTEL_TURKESTAN", desc: "Мұрагерлік қонақ үй, Қожа Ахмет Яссауи кесенесі жанында, 30 бөлме", priceMin: 200_000_000, priceMax: 800_000_000, supplyMin: 20_000, supplyMax: 80_000 },
  // Agriculture — EN
  { prefix: "KZ_AGRI_KOSTANAY", desc: "Wheat farm, 5000 ha, Kostanay Oblast, grain elevator on-site", priceMin: 1_000_000_000, priceMax: 4_000_000_000, supplyMin: 100_000, supplyMax: 400_000 },
  // Agriculture — RU
  { prefix: "KZ_AGRI_ALMATY", desc: "Яблоневый сад, 200 га, Алматинская обл., сорт Апорт, холодильник", priceMin: 500_000_000, priceMax: 2_000_000_000, supplyMin: 50_000, supplyMax: 200_000 },
  // Agriculture — KZ
  { prefix: "KZ_AGRI_SHYMKENT", desc: "Мақта плантациясы, 1000 га, Түркістан облысы, өңдеу зауыты", priceMin: 800_000_000, priceMax: 3_000_000_000, supplyMin: 80_000, supplyMax: 300_000 },
  { prefix: "KZ_AGRI_KARAGANDA", desc: "Мал шаруашылығы, 3000 бас, Қарағанды облысы, Ангус тұқымы", priceMin: 600_000_000, priceMax: 2_500_000_000, supplyMin: 60_000, supplyMax: 250_000 },
  // Mining — EN
  { prefix: "KZ_MINING_KARAGANDA", desc: "Coal mine license, Karaganda basin, 50 years, 2M ton/year", priceMin: 5_000_000_000, priceMax: 20_000_000_000, supplyMin: 500_000, supplyMax: 2_000_000 },
  // Mining — RU
  { prefix: "KZ_MINING_KOSTANAY", desc: "Карьер железной руды, Костанайская обл., открытый, 500 тыс. тонн", priceMin: 3_000_000_000, priceMax: 10_000_000_000, supplyMin: 300_000, supplyMax: 1_000_000 },
  // Mining — KZ
  { prefix: "KZ_MINING_ATYRAU", desc: "Сирек жер элементтерін өндіру құқығы, Атырау облысы, барлау рұқсаты", priceMin: 1_000_000_000, priceMax: 5_000_000_000, supplyMin: 100_000, supplyMax: 500_000 },
  // Extra diverse — RU
  { prefix: "KZ_APT_PAVLODAR", desc: "2-комнатная квартира, 65 м², Павлодар, центр, евроремонт", priceMin: 15_000_000, priceMax: 35_000_000, supplyMin: 1_500, supplyMax: 3_500 },
  { prefix: "KZ_HOUSE_SEMEY", desc: "Частный дом, 150 м², Семей, набережная, 10 соток", priceMin: 20_000_000, priceMax: 50_000_000, supplyMin: 2_000, supplyMax: 5_000 },
  // Extra diverse — KZ
  { prefix: "KZ_COMM_TARAZ", desc: "Сауда орталығы, 2000 м², Тараз, Төле Би даңғылы, retail + фуд-корт", priceMin: 300_000_000, priceMax: 800_000_000, supplyMin: 30_000, supplyMax: 80_000 },
  // Extra diverse — EN
  { prefix: "KZ_CAR_URALSK", desc: "Truck fleet, 25 Volvo FH16 units, Uralsk logistics hub", priceMin: 400_000_000, priceMax: 1_000_000_000, supplyMin: 40_000, supplyMax: 100_000 },
  { prefix: "KZ_LAND_TALDYKORGAN", desc: "Agricultural land, 300 ha, Almaty Oblast, irrigated, Taldykorgan", priceMin: 200_000_000, priceMax: 800_000_000, supplyMin: 20_000, supplyMax: 80_000 },
  // Extra diverse — RU
  { prefix: "KZ_EQUIP_PAVLODAR", desc: "Оборудование алюминиевого завода, Павлодар, 2023, электролизные ванны", priceMin: 1_000_000_000, priceMax: 3_000_000_000, supplyMin: 100_000, supplyMax: 300_000 },
  { prefix: "KZ_IP_ALMATY_02", desc: "SaaS CRM-платформа для рынка Центральной Азии, 5 тыс. клиентов", priceMin: 50_000_000, priceMax: 200_000_000, supplyMin: 5_000, supplyMax: 20_000 },
];

// Status distribution for generated assets (150 total)
const GENERATED_STATUS_DISTRIBUTION: { status: AssetStatus; count: number; verified: boolean; lawyerNeeded: boolean }[] = [
  { status: AssetStatus.PendingVerification, count: 15, verified: false, lawyerNeeded: false },
  { status: AssetStatus.NotaryPreCheck, count: 10, verified: true, lawyerNeeded: false },
  { status: AssetStatus.Verified, count: 13, verified: true, lawyerNeeded: false },
  { status: AssetStatus.PendingEvaluation, count: 10, verified: true, lawyerNeeded: false },
  { status: AssetStatus.Evaluated, count: 10, verified: true, lawyerNeeded: false },
  { status: AssetStatus.Funding, count: 12, verified: true, lawyerNeeded: false },
  { status: AssetStatus.InLegalPool, count: 9, verified: true, lawyerNeeded: false },
  { status: AssetStatus.LegalProcessing, count: 9, verified: true, lawyerNeeded: true },
  { status: AssetStatus.LegallyBound, count: 9, verified: true, lawyerNeeded: true },
  { status: AssetStatus.NotaryPostCheck, count: 9, verified: true, lawyerNeeded: true },
  { status: AssetStatus.Fractionalized, count: 16, verified: true, lawyerNeeded: true },
  { status: AssetStatus.Dissolved, count: 7, verified: true, lawyerNeeded: false },
  { status: AssetStatus.Cancelled, count: 6, verified: false, lawyerNeeded: false },
  { status: AssetStatus.LockedInContract, count: 15, verified: true, lawyerNeeded: true },
];

function generateAssetDefs(): AssetDef[] {
  const defs: AssetDef[] = [];
  let globalIdx = 0;

  for (const { status, count, verified, lawyerNeeded } of GENERATED_STATUS_DISTRIBUTION) {
    for (let i = 0; i < count; i++) {
      const tmpl = TEMPLATES[globalIdx % TEMPLATES.length];
      const suffix = String(globalIdx + 1).padStart(3, "0");
      const label = `${tmpl.prefix}_G${suffix}`;
      const id = assetIdHex(label);
      const price = seededInt(globalIdx * 7 + 1, tmpl.priceMin, tmpl.priceMax);
      const supply = seededInt(globalIdx * 7 + 2, tmpl.supplyMin, tmpl.supplyMax);

      defs.push({
        id,
        label,
        description: `${tmpl.desc}. ${s3Url(label, "docs.pdf")}`,
        ownerIndex: globalIdx % KZ_USERS.length,
        status,
        verificationThreshold: 2,
        verificationCount: verified ? 2 : (status === AssetStatus.Cancelled ? seededInt(globalIdx, 0, 1) : 0),
        minimumPrice: verified ? price : undefined,
        totalSupply: verified ? supply : undefined,
        fundingTarget: verified ? price : undefined,
        lawyerIndex: lawyerNeeded ? (globalIdx % KZ_LAWYERS.length) : undefined,
      });
      globalIdx++;
    }
  }
  return defs;
}

const ASSET_DEFS: AssetDef[] = [...HARDCODED_DEFS, ...generateAssetDefs()];

export const KZ_ASSETS: Asset[] = ASSET_DEFS.map(makeAsset);

// ─── Vaults (only for evaluated+ assets) ─────────────────────────────────────

const VAULT_ELIGIBLE_STATUSES = new Set([
  AssetStatus.Evaluated, AssetStatus.Funding, AssetStatus.InLegalPool,
  AssetStatus.LegalProcessing, AssetStatus.LegallyBound, AssetStatus.NotaryPostCheck,
  AssetStatus.Fractionalized, AssetStatus.Dissolved, AssetStatus.LockedInContract,
]);

function makeVault(asset: Asset, statusOverride?: VaultStatus): Vault {
  const status = statusOverride ?? (
    asset.status === AssetStatus.Dissolved ? VaultStatus.Dissolved :
    asset.status === AssetStatus.Cancelled ? VaultStatus.Dissolved :
    VaultStatus.Active
  );
  return {
    assetId: asset.assetId,
    owner: asset.currentOwner,
    fractionMint: asset.fractionMint ?? `fraction-mint-${asset.assetId.slice(0, 16)}`,
    totalSupply: asset.totalSupply ?? 10_000,
    tokenPriceLamports: asset.minimumPrice ? Math.floor(asset.minimumPrice / (asset.totalSupply ?? 10_000)) : 0,
    status,
    createdAt: asset.createdAt,
  };
}

const vaultEligible = KZ_ASSETS.filter(a => VAULT_ELIGIBLE_STATUSES.has(a.status));
export const KZ_VAULTS: Vault[] = vaultEligible.map((asset, i) => {
  if (asset.status === AssetStatus.Fractionalized && i % 5 === 0) {
    return makeVault(asset, VaultStatus.BuyoutProposed);
  }
  return makeVault(asset);
});

// ─── Funding Campaigns (only for funding+ assets) ────────────────────────────

const CAMPAIGN_ELIGIBLE_STATUSES = new Set([
  AssetStatus.Funding, AssetStatus.InLegalPool, AssetStatus.LegalProcessing,
  AssetStatus.LegallyBound, AssetStatus.NotaryPostCheck, AssetStatus.Fractionalized,
  AssetStatus.LockedInContract, AssetStatus.Dissolved,
]);

function makeCampaign(asset: Asset, index: number): FundingCampaign {
  const target = asset.fundingTarget ?? asset.minimumPrice ?? 10_000_000;

  let status: CampaignStatus;
  let totalRaised: number;

  switch (asset.status) {
    case AssetStatus.Funding: {
      status = CampaignStatus.Open;
      // Varied fill: 15%-95% depending on index
      const fillPct = [0.15, 0.30, 0.50, 0.65, 0.80, 0.88, 0.92, 0.95][index % 8] ?? 0.5;
      totalRaised = Math.floor(target * fillPct);
      break;
    }
    case AssetStatus.InLegalPool:
    case AssetStatus.LegalProcessing:
    case AssetStatus.LegallyBound:
    case AssetStatus.NotaryPostCheck:
      status = CampaignStatus.Funded;
      totalRaised = target;
      break;
    case AssetStatus.Fractionalized:
    case AssetStatus.LockedInContract:
      status = CampaignStatus.Settled;
      totalRaised = target;
      break;
    case AssetStatus.Dissolved:
      status = CampaignStatus.Failed;
      totalRaised = Math.floor(target * (0.10 + seededRandom(index) * 0.25));
      break;
    default:
      status = CampaignStatus.Cancelled;
      totalRaised = 0;
  }

  return {
    assetId: asset.assetId,
    status,
    endTime: new Date(now.getTime() + (status === CampaignStatus.Failed ? -7 * DAY : 30 * DAY)),
    fundingTarget: target,
    totalRaised,
    paymentMint: "So11111111111111111111111111111111111111112",
  };
}

const campaignEligible = KZ_ASSETS.filter(a => CAMPAIGN_ELIGIBLE_STATUSES.has(a.status));
export const KZ_CAMPAIGNS: FundingCampaign[] = campaignEligible.map((asset, i) => makeCampaign(asset, i));

// ─── Buyout Auctions (only for fractionalized assets) ────────────────────────

const buyoutEligible = KZ_ASSETS.filter(a => a.status === AssetStatus.Fractionalized);

function makeBuyout(asset: Asset, index: number): BuyoutAuction {
  const buyoutId = createHash("sha256").update(`buyout-${asset.assetId}-${index}`).digest("hex").slice(0, 32);
  const proposer = KZ_USERS[index % KZ_USERS.length];
  const tokenPrice = asset.minimumPrice ? Math.floor(asset.minimumPrice / (asset.totalSupply ?? 10_000)) : 1000;
  const offerPerToken = Math.floor(tokenPrice * (1.05 + seededRandom(index * 3) * 0.30));

  let status: BuyoutStatus;
  let acceptWeighted: number;
  let rejectWeighted: number;

  const mod = index % 5;
  switch (mod) {
    case 0:
      status = BuyoutStatus.Proposed;
      acceptWeighted = 2 + seededInt(index, 0, 4);
      rejectWeighted = seededInt(index + 1, 0, 2);
      break;
    case 1:
      status = BuyoutStatus.Accepted;
      acceptWeighted = 7 + seededInt(index, 0, 3);
      rejectWeighted = seededInt(index + 1, 0, 3);
      break;
    case 2:
      status = BuyoutStatus.Rejected;
      acceptWeighted = seededInt(index, 0, 3);
      rejectWeighted = 7 + seededInt(index + 1, 0, 3);
      break;
    case 3:
      status = BuyoutStatus.Executed;
      acceptWeighted = 8 + seededInt(index, 0, 2);
      rejectWeighted = 1;
      break;
    default:
      status = BuyoutStatus.Expired;
      acceptWeighted = seededInt(index, 1, 4);
      rejectWeighted = seededInt(index + 1, 1, 4);
      break;
  }

  return {
    assetId: asset.assetId,
    buyoutId,
    proposer: proposer.wallet,
    offerPerToken,
    voteDeadline: new Date(now.getTime() + (status === BuyoutStatus.Expired ? -7 * DAY : 14 * DAY)),
    quorumBps: 5000,
    acceptWeighted,
    rejectWeighted,
    status,
  };
}

// Primary buyouts (one per fractionalized asset) + extra rounds for some
const primaryBuyouts = buyoutEligible.map((asset, i) => makeBuyout(asset, i));
const extraBuyouts: BuyoutAuction[] = [];
// Add second buyout rounds for ~40% of fractionalized assets (different proposers, older dates)
for (let i = 0; i < buyoutEligible.length; i++) {
  if (i % 3 !== 0) continue; // every 3rd gets a second round
  const asset = buyoutEligible[i];
  const extra = makeBuyout(asset, i + 100); // different seed → different status/proposer
  extra.buyoutId = createHash("sha256").update(`buyout-extra-${asset.assetId}`).digest("hex").slice(0, 32);
  extraBuyouts.push(extra);
}
export const KZ_BUYOUTS: BuyoutAuction[] = [...primaryBuyouts, ...extraBuyouts];

// ─── Investor Deposits (for campaigns with raised funds) ─────────────────────

function makeDeposits(): InvestorDeposit[] {
  const deposits: InvestorDeposit[] = [];
  for (const campaign of KZ_CAMPAIGNS) {
    if (campaign.totalRaised <= 0) continue;
    const investorCount = 2 + seededInt(campaign.assetId.charCodeAt(0), 0, 4);
    const perInvestor = Math.floor(campaign.totalRaised / investorCount);
    for (let i = 0; i < investorCount; i++) {
      const investor = KZ_USERS[i % KZ_USERS.length];
      deposits.push({
        assetId: campaign.assetId,
        investor: investor.wallet,
        amount: i === investorCount - 1
          ? campaign.totalRaised - perInvestor * (investorCount - 1)
          : perInvestor,
        isClaimed: campaign.status === CampaignStatus.Settled,
        isRefunded: campaign.status === CampaignStatus.Failed,
      });
    }
  }
  return deposits;
}

export const KZ_DEPOSITS: InvestorDeposit[] = makeDeposits();

// ─── Buyout Votes ────────────────────────────────────────────────────────────

function makeBuyoutVotes(): BuyoutVote[] {
  const votes: BuyoutVote[] = [];
  for (const buyout of KZ_BUYOUTS) {
    const totalVotes = buyout.acceptWeighted + buyout.rejectWeighted;
    if (totalVotes === 0) continue;
    let approveCount = buyout.acceptWeighted;
    const allVoters = [...KZ_USERS, ...KZ_NOTARIES];
    for (let i = 0; i < totalVotes && i < allVoters.length; i++) {
      const approve = approveCount > 0;
      if (approve) approveCount--;
      votes.push({
        assetId: buyout.assetId,
        buyoutId: buyout.buyoutId,
        voter: allVoters[i].wallet,
        approve,
        weight: 1,
      });
    }
  }
  return votes;
}

export const KZ_VOTES: BuyoutVote[] = makeBuyoutVotes();

// ─── Markets (for fractionalized assets) ─────────────────────────────────────

const fractionalizedAssets = KZ_ASSETS.filter(a => a.status === AssetStatus.Fractionalized);
const SETTLEMENT_AUTHORITY = KZ_ADMINS[0].wallet;
const QUOTE_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v"; // USDC

export const KZ_MARKETS: MarketConfig[] = fractionalizedAssets.map((asset, i) => ({
  fractionMint: asset.fractionMint!,
  assetId: asset.assetId,
  quoteMint: QUOTE_MINT,
  settlementAuthority: SETTLEMENT_AUTHORITY,
  paused: i % 7 === 0, // ~3 paused out of ~20
}));

function makeSettlementBatches(): SettlementBatch[] {
  const batches: SettlementBatch[] = [];
  for (const market of KZ_MARKETS) {
    if (market.paused) continue;
    const batchCount = 2 + seededInt(market.fractionMint.charCodeAt(5) ?? 0, 0, 2);
    for (let b = 0; b < batchCount; b++) {
      const batchId = createHash("sha256").update(`batch-${market.fractionMint}-${b}`).digest("hex").slice(0, 32);
      batches.push({
        fractionMint: market.fractionMint,
        batchId,
        status: b === batchCount - 1 ? SettlementStatus.Pending : SettlementStatus.Settled,
        tradesCount: seededInt(b * 10 + market.fractionMint.charCodeAt(0), 5, 50),
        totalVolume: seededInt(b * 10 + market.fractionMint.charCodeAt(1), 1_000_000, 50_000_000),
      });
    }
  }
  return batches;
}

export const KZ_SETTLEMENT_BATCHES: SettlementBatch[] = makeSettlementBatches();

// ─── Agreements (Deals) — 30 diverse deals ───────────────────────────────────

function agreementId(label: string): string {
  return createHash("sha256").update(label).digest("hex").slice(0, 64);
}

const zeroPay: Payment = { amount: 0n, mint: null };

function salePay(lamports: number): Payment {
  return { amount: BigInt(lamports), mint: "So11111111111111111111111111111111111111112" };
}

function usdcPay(amount: number): Payment {
  return { amount: BigInt(amount), mint: QUOTE_MINT };
}

const verifiedAssets = KZ_ASSETS.filter(a => a.status === AssetStatus.Verified);
const lockedAssets = KZ_ASSETS.filter(a => a.status === AssetStatus.LockedInContract);
const evaluatedAssets = KZ_ASSETS.filter(a => a.status === AssetStatus.Evaluated);

function makeAgreement(
  label: string, type: AgreementType, status: AgreementStatus,
  partyAIdx: number, partyBIdx: number,
  opts: {
    assetA?: string; assetB?: string;
    paymentA?: Payment; paymentB?: Payment;
    daysAgo?: number; expiryDays?: number;
    parentId?: string; addendumType?: AddendumType;
    isTerminated?: boolean;
  } = {},
): Agreement {
  const daysAgo = opts.daysAgo ?? 5;
  return {
    agreementId: agreementId(label),
    agreementType: type,
    partyA: KZ_USERS[partyAIdx % KZ_USERS.length].wallet,
    partyB: KZ_USERS[partyBIdx % KZ_USERS.length].wallet,
    assetA: opts.assetA ?? null,
    assetB: opts.assetB ?? null,
    paymentA: opts.paymentA ?? zeroPay,
    paymentB: opts.paymentB ?? zeroPay,
    expirationTime: new Date(now.getTime() + (opts.expiryDays ?? 30) * DAY),
    status,
    parentAgreementId: opts.parentId ?? null,
    addendumType: opts.addendumType ?? null,
    isTerminated: opts.isTerminated ?? false,
    forcedTransferReason: null,
    proposedRecipient: null,
    votingEnd: null,
    minVoters: 0,
    approvalCount: 0,
    rejectionCount: 0,
    createdAt: new Date(now.getTime() - daysAgo * DAY),
    updatedAt: new Date(now.getTime() - Math.max(0, daysAgo - 2) * DAY),
  };
}

export const KZ_AGREEMENTS: Agreement[] = [
  // ── Active sales (Proposed) ──
  makeAgreement("KZ_DEAL_SALE_01", AgreementType.Sale, AgreementStatus.Proposed, 0, 1, { assetA: verifiedAssets[0]?.assetId, paymentB: salePay(50_000_000_000), daysAgo: 2 }),
  makeAgreement("KZ_DEAL_SALE_02", AgreementType.Sale, AgreementStatus.Proposed, 2, 3, { assetA: verifiedAssets[1]?.assetId, paymentB: usdcPay(100_000_000), daysAgo: 1 }),
  makeAgreement("KZ_DEAL_SALE_03", AgreementType.Sale, AgreementStatus.Proposed, 4, 0, { assetA: verifiedAssets[2]?.assetId, paymentB: salePay(75_000_000_000), daysAgo: 3 }),

  // ── Accepted & locked ──
  makeAgreement("KZ_DEAL_BARTER_01", AgreementType.Barter, AgreementStatus.AcceptedAndLocked, 1, 2, { assetA: lockedAssets[0]?.assetId, assetB: lockedAssets[1]?.assetId, daysAgo: 5 }),
  makeAgreement("KZ_DEAL_SALE_LOCKED_01", AgreementType.Sale, AgreementStatus.AcceptedAndLocked, 3, 4, { assetA: lockedAssets[2]?.assetId, paymentB: salePay(180_000_000_000), daysAgo: 4 }),
  makeAgreement("KZ_DEAL_TEMP_01", AgreementType.TemporaryExchange, AgreementStatus.AcceptedAndLocked, 0, 3, { assetA: lockedAssets[0]?.assetId, assetB: lockedAssets[1]?.assetId, daysAgo: 3, expiryDays: 90 }),

  // ── Executed deals (completed) ──
  makeAgreement("KZ_DEAL_EXEC_SALE_01", AgreementType.Sale, AgreementStatus.Executed, 2, 3, { assetA: verifiedAssets[3]?.assetId, paymentB: salePay(180_000_000_000), daysAgo: 10, expiryDays: -1 }),
  makeAgreement("KZ_DEAL_EXEC_SALE_02", AgreementType.Sale, AgreementStatus.Executed, 0, 4, { assetA: evaluatedAssets[0]?.assetId, paymentB: usdcPay(22_000_000), daysAgo: 20, expiryDays: -5 }),
  makeAgreement("KZ_DEAL_EXEC_BARTER_01", AgreementType.Barter, AgreementStatus.Executed, 1, 4, { assetA: verifiedAssets[4]?.assetId, assetB: evaluatedAssets[1]?.assetId, daysAgo: 15, expiryDays: -3 }),
  makeAgreement("KZ_DEAL_EXEC_GIFT_01", AgreementType.Gift, AgreementStatus.Executed, 3, 0, { assetA: evaluatedAssets[2]?.assetId, daysAgo: 25, expiryDays: -10 }),
  makeAgreement("KZ_DEAL_EXEC_SURCHARGE_01", AgreementType.BarterWithSurcharge, AgreementStatus.Executed, 2, 1, { assetA: evaluatedAssets[3]?.assetId, assetB: verifiedAssets[0]?.assetId, paymentA: salePay(5_000_000_000), daysAgo: 12, expiryDays: -2 }),

  // ── Cancelled deals ──
  makeAgreement("KZ_DEAL_CANCEL_01", AgreementType.Gift, AgreementStatus.Cancelled, 0, 4, { assetA: verifiedAssets[2]?.assetId, daysAgo: 15, expiryDays: 7 }),
  makeAgreement("KZ_DEAL_CANCEL_02", AgreementType.Sale, AgreementStatus.Cancelled, 3, 1, { assetA: verifiedAssets[3]?.assetId, paymentB: salePay(25_000_000_000), daysAgo: 8 }),
  makeAgreement("KZ_DEAL_CANCEL_03", AgreementType.Barter, AgreementStatus.Cancelled, 4, 2, { assetA: evaluatedAssets[0]?.assetId, assetB: evaluatedAssets[1]?.assetId, daysAgo: 18 }),

  // ── Expired deals ──
  makeAgreement("KZ_DEAL_EXPIRED_01", AgreementType.BarterWithSurcharge, AgreementStatus.ExpiredReverted, 3, 4, { assetA: verifiedAssets[3]?.assetId, assetB: verifiedAssets[4]?.assetId, paymentA: salePay(10_000_000_000), daysAgo: 20, expiryDays: -3 }),
  makeAgreement("KZ_DEAL_EXPIRED_02", AgreementType.Sale, AgreementStatus.ExpiredReverted, 1, 0, { assetA: evaluatedAssets[2]?.assetId, paymentB: salePay(65_000_000_000), daysAgo: 30, expiryDays: -7 }),
  makeAgreement("KZ_DEAL_EXPIRED_03", AgreementType.TemporaryExchange, AgreementStatus.ExpiredReverted, 2, 4, { assetA: verifiedAssets[1]?.assetId, assetB: evaluatedAssets[3]?.assetId, daysAgo: 45, expiryDays: -15 }),

  // ── Active gifts and exchanges ──
  makeAgreement("KZ_DEAL_GIFT_01", AgreementType.Gift, AgreementStatus.Proposed, 1, 3, { assetA: verifiedAssets[4]?.assetId, daysAgo: 1 }),
  makeAgreement("KZ_DEAL_GIFT_02", AgreementType.Gift, AgreementStatus.Proposed, 4, 2, { assetA: evaluatedAssets[0]?.assetId, daysAgo: 0 }),

  // ── Barter with surcharge (active) ──
  makeAgreement("KZ_DEAL_SURCHARGE_01", AgreementType.BarterWithSurcharge, AgreementStatus.Proposed, 0, 2, { assetA: verifiedAssets[0]?.assetId, assetB: evaluatedAssets[1]?.assetId, paymentB: salePay(20_000_000_000), daysAgo: 1 }),

  // ── Temporary exchange (active) ──
  makeAgreement("KZ_DEAL_TEMP_02", AgreementType.TemporaryExchange, AgreementStatus.Proposed, 3, 1, { assetA: verifiedAssets[2]?.assetId, assetB: evaluatedAssets[3]?.assetId, daysAgo: 2, expiryDays: 60 }),

  // ── Addenda ──
  makeAgreement("KZ_ADDENDUM_MOD_01", AgreementType.Sale, AgreementStatus.Proposed, 2, 3, {
    paymentB: salePay(200_000_000_000),
    parentId: agreementId("KZ_DEAL_EXEC_SALE_01"),
    addendumType: AddendumType.Modification,
    daysAgo: 5,
  }),
  makeAgreement("KZ_ADDENDUM_MOD_02", AgreementType.Sale, AgreementStatus.Executed, 0, 4, {
    paymentB: usdcPay(25_000_000),
    parentId: agreementId("KZ_DEAL_EXEC_SALE_02"),
    addendumType: AddendumType.Modification,
    daysAgo: 10, expiryDays: -2,
  }),
  makeAgreement("KZ_ADDENDUM_TERM_01", AgreementType.Barter, AgreementStatus.Executed, 1, 4, {
    parentId: agreementId("KZ_DEAL_EXEC_BARTER_01"),
    addendumType: AddendumType.Termination,
    isTerminated: true,
    daysAgo: 8, expiryDays: -1,
  }),

  // ── More proposed sales (high value) ──
  makeAgreement("KZ_DEAL_SALE_HV_01", AgreementType.Sale, AgreementStatus.Proposed, 1, 3, { assetA: verifiedAssets[0]?.assetId, paymentB: salePay(350_000_000_000), daysAgo: 0, expiryDays: 45 }),
  makeAgreement("KZ_DEAL_SALE_HV_02", AgreementType.Sale, AgreementStatus.Proposed, 4, 1, { assetA: verifiedAssets[1]?.assetId, paymentB: usdcPay(180_000_000), daysAgo: 1, expiryDays: 30 }),

  // ── Direct transfers ──
  makeAgreement("KZ_DEAL_TRANSFER_01", AgreementType.DirectTransfer, AgreementStatus.Executed, 0, 2, { assetA: evaluatedAssets[0]?.assetId, daysAgo: 7, expiryDays: -1 }),
  makeAgreement("KZ_DEAL_TRANSFER_02", AgreementType.DirectTransfer, AgreementStatus.Proposed, 3, 4, { assetA: verifiedAssets[3]?.assetId, daysAgo: 0 }),
];

// ─── Forced Transfers (VotingInProgress) ─────────────────────────────────────

export const KZ_FORCED_TRANSFERS: Agreement[] = [
  // Incapacitation — partial voting, owner can veto
  {
    agreementId: agreementId("KZ_TRANSFER_INCAP_01"),
    agreementType: AgreementType.ForcedTransfer,
    partyA: KZ_USERS[0].wallet,
    partyB: null,
    assetA: verifiedAssets[0]?.assetId ?? "no-asset",
    assetB: null,
    paymentA: zeroPay, paymentB: zeroPay,
    expirationTime: new Date(now.getTime() + 14 * DAY),
    status: AgreementStatus.VotingInProgress,
    parentAgreementId: null, addendumType: null, isTerminated: false,
    forcedTransferReason: ForcedTransferReason.Incapacitation,
    proposedRecipient: KZ_USERS[1].wallet,
    votingEnd: new Date(now.getTime() + 14 * DAY),
    minVoters: 3, approvalCount: 1, rejectionCount: 0,
    createdAt: new Date(now.getTime() - 3 * DAY),
    updatedAt: new Date(now.getTime() - 1 * DAY),
  },
  // Incapacitation — more votes, nearly resolved
  {
    agreementId: agreementId("KZ_TRANSFER_INCAP_02"),
    agreementType: AgreementType.ForcedTransfer,
    partyA: KZ_USERS[2].wallet,
    partyB: null,
    assetA: verifiedAssets[2]?.assetId ?? "no-asset",
    assetB: null,
    paymentA: zeroPay, paymentB: zeroPay,
    expirationTime: new Date(now.getTime() + 7 * DAY),
    status: AgreementStatus.VotingInProgress,
    parentAgreementId: null, addendumType: null, isTerminated: false,
    forcedTransferReason: ForcedTransferReason.Incapacitation,
    proposedRecipient: KZ_USERS[3].wallet,
    votingEnd: new Date(now.getTime() + 7 * DAY),
    minVoters: 5, approvalCount: 3, rejectionCount: 1,
    createdAt: new Date(now.getTime() - 10 * DAY),
    updatedAt: new Date(now.getTime() - 1 * DAY),
  },
  // Court order — active voting
  {
    agreementId: agreementId("KZ_TRANSFER_COURT_01"),
    agreementType: AgreementType.ForcedTransfer,
    partyA: KZ_USERS[2].wallet,
    partyB: null,
    assetA: verifiedAssets[1]?.assetId ?? "no-asset",
    assetB: null,
    paymentA: zeroPay, paymentB: zeroPay,
    expirationTime: new Date(now.getTime() + 14 * DAY),
    status: AgreementStatus.VotingInProgress,
    parentAgreementId: null, addendumType: null, isTerminated: false,
    forcedTransferReason: ForcedTransferReason.CourtOrder,
    proposedRecipient: KZ_USERS[3].wallet,
    votingEnd: new Date(now.getTime() + 14 * DAY),
    minVoters: 3, approvalCount: 2, rejectionCount: 1,
    createdAt: new Date(now.getTime() - 5 * DAY),
    updatedAt: new Date(now.getTime() - 1 * DAY),
  },
  // Court order — almost done
  {
    agreementId: agreementId("KZ_TRANSFER_COURT_02"),
    agreementType: AgreementType.ForcedTransfer,
    partyA: KZ_USERS[4].wallet,
    partyB: null,
    assetA: verifiedAssets[3]?.assetId ?? "no-asset",
    assetB: null,
    paymentA: zeroPay, paymentB: zeroPay,
    expirationTime: new Date(now.getTime() + 3 * DAY),
    status: AgreementStatus.VotingInProgress,
    parentAgreementId: null, addendumType: null, isTerminated: false,
    forcedTransferReason: ForcedTransferReason.CourtOrder,
    proposedRecipient: KZ_USERS[0].wallet,
    votingEnd: new Date(now.getTime() + 3 * DAY),
    minVoters: 5, approvalCount: 4, rejectionCount: 0,
    createdAt: new Date(now.getTime() - 12 * DAY),
    updatedAt: new Date(now.getTime() - 1 * DAY),
  },
  // Executed forced transfer
  {
    agreementId: agreementId("KZ_TRANSFER_EXEC_01"),
    agreementType: AgreementType.ForcedTransfer,
    partyA: KZ_USERS[1].wallet,
    partyB: null,
    assetA: evaluatedAssets[0]?.assetId ?? "no-asset",
    assetB: null,
    paymentA: zeroPay, paymentB: zeroPay,
    expirationTime: new Date(now.getTime() - 5 * DAY),
    status: AgreementStatus.Executed,
    parentAgreementId: null, addendumType: null, isTerminated: false,
    forcedTransferReason: ForcedTransferReason.CourtOrder,
    proposedRecipient: KZ_USERS[4].wallet,
    votingEnd: new Date(now.getTime() - 5 * DAY),
    minVoters: 3, approvalCount: 3, rejectionCount: 0,
    createdAt: new Date(now.getTime() - 30 * DAY),
    updatedAt: new Date(now.getTime() - 5 * DAY),
  },
  // Vetoed transfer (incapacitation — owner proved life)
  {
    agreementId: agreementId("KZ_TRANSFER_VETOED_01"),
    agreementType: AgreementType.ForcedTransfer,
    partyA: KZ_USERS[3].wallet,
    partyB: null,
    assetA: evaluatedAssets[1]?.assetId ?? "no-asset",
    assetB: null,
    paymentA: zeroPay, paymentB: zeroPay,
    expirationTime: new Date(now.getTime() - 10 * DAY),
    status: AgreementStatus.Vetoed,
    parentAgreementId: null, addendumType: null, isTerminated: false,
    forcedTransferReason: ForcedTransferReason.Incapacitation,
    proposedRecipient: KZ_USERS[2].wallet,
    votingEnd: new Date(now.getTime() - 10 * DAY),
    minVoters: 3, approvalCount: 2, rejectionCount: 0,
    createdAt: new Date(now.getTime() - 25 * DAY),
    updatedAt: new Date(now.getTime() - 10 * DAY),
  },
  // Expired transfer (not enough voters)
  {
    agreementId: agreementId("KZ_TRANSFER_EXPIRED_01"),
    agreementType: AgreementType.ForcedTransfer,
    partyA: KZ_USERS[0].wallet,
    partyB: null,
    assetA: evaluatedAssets[2]?.assetId ?? "no-asset",
    assetB: null,
    paymentA: zeroPay, paymentB: zeroPay,
    expirationTime: new Date(now.getTime() - 7 * DAY),
    status: AgreementStatus.ExpiredReverted,
    parentAgreementId: null, addendumType: null, isTerminated: false,
    forcedTransferReason: ForcedTransferReason.Incapacitation,
    proposedRecipient: KZ_USERS[4].wallet,
    votingEnd: new Date(now.getTime() - 7 * DAY),
    minVoters: 5, approvalCount: 1, rejectionCount: 1,
    createdAt: new Date(now.getTime() - 40 * DAY),
    updatedAt: new Date(now.getTime() - 7 * DAY),
  },
  // Fresh incapacitation — just created, no votes yet
  {
    agreementId: agreementId("KZ_TRANSFER_INCAP_03"),
    agreementType: AgreementType.ForcedTransfer,
    partyA: KZ_USERS[4].wallet,
    partyB: null,
    assetA: verifiedAssets[4]?.assetId ?? "no-asset",
    assetB: null,
    paymentA: zeroPay, paymentB: zeroPay,
    expirationTime: new Date(now.getTime() + 28 * DAY),
    status: AgreementStatus.VotingInProgress,
    parentAgreementId: null, addendumType: null, isTerminated: false,
    forcedTransferReason: ForcedTransferReason.Incapacitation,
    proposedRecipient: KZ_USERS[1].wallet,
    votingEnd: new Date(now.getTime() + 28 * DAY),
    minVoters: 3, approvalCount: 0, rejectionCount: 0,
    createdAt: new Date(now.getTime() - 1 * DAY),
    updatedAt: now,
  },
];

// ─── Transfer Votes ──────────────────────────────────────────────────────────

export const KZ_TRANSFER_VOTES: AgreementVote[] = [
  // INCAP_01: 1 approve
  { agreementId: agreementId("KZ_TRANSFER_INCAP_01"), voter: KZ_NOTARIES[0].wallet, approve: true, votedAt: new Date(now.getTime() - 1 * DAY) },

  // INCAP_02: 3 approve + 1 reject
  { agreementId: agreementId("KZ_TRANSFER_INCAP_02"), voter: KZ_NOTARIES[0].wallet, approve: true, votedAt: new Date(now.getTime() - 5 * DAY) },
  { agreementId: agreementId("KZ_TRANSFER_INCAP_02"), voter: KZ_NOTARIES[1].wallet, approve: true, votedAt: new Date(now.getTime() - 4 * DAY) },
  { agreementId: agreementId("KZ_TRANSFER_INCAP_02"), voter: KZ_NOTARIES[2].wallet, approve: true, votedAt: new Date(now.getTime() - 3 * DAY) },
  { agreementId: agreementId("KZ_TRANSFER_INCAP_02"), voter: KZ_VERIFIERS[0].wallet, approve: false, votedAt: new Date(now.getTime() - 2 * DAY) },

  // COURT_01: 2 approve + 1 reject
  { agreementId: agreementId("KZ_TRANSFER_COURT_01"), voter: KZ_NOTARIES[0].wallet, approve: true, votedAt: new Date(now.getTime() - 2 * DAY) },
  { agreementId: agreementId("KZ_TRANSFER_COURT_01"), voter: KZ_NOTARIES[1].wallet, approve: true, votedAt: new Date(now.getTime() - 1 * DAY) },
  { agreementId: agreementId("KZ_TRANSFER_COURT_01"), voter: KZ_VERIFIERS[0].wallet, approve: false, votedAt: new Date(now.getTime() - 1 * DAY) },

  // COURT_02: 4 approve
  { agreementId: agreementId("KZ_TRANSFER_COURT_02"), voter: KZ_NOTARIES[0].wallet, approve: true, votedAt: new Date(now.getTime() - 8 * DAY) },
  { agreementId: agreementId("KZ_TRANSFER_COURT_02"), voter: KZ_NOTARIES[1].wallet, approve: true, votedAt: new Date(now.getTime() - 6 * DAY) },
  { agreementId: agreementId("KZ_TRANSFER_COURT_02"), voter: KZ_NOTARIES[2].wallet, approve: true, votedAt: new Date(now.getTime() - 4 * DAY) },
  { agreementId: agreementId("KZ_TRANSFER_COURT_02"), voter: KZ_NOTARIES[3].wallet, approve: true, votedAt: new Date(now.getTime() - 2 * DAY) },

  // EXEC_01: 3 approve (completed)
  { agreementId: agreementId("KZ_TRANSFER_EXEC_01"), voter: KZ_NOTARIES[0].wallet, approve: true, votedAt: new Date(now.getTime() - 15 * DAY) },
  { agreementId: agreementId("KZ_TRANSFER_EXEC_01"), voter: KZ_NOTARIES[1].wallet, approve: true, votedAt: new Date(now.getTime() - 12 * DAY) },
  { agreementId: agreementId("KZ_TRANSFER_EXEC_01"), voter: KZ_NOTARIES[2].wallet, approve: true, votedAt: new Date(now.getTime() - 8 * DAY) },

  // VETOED_01: 2 approve (then owner vetoed)
  { agreementId: agreementId("KZ_TRANSFER_VETOED_01"), voter: KZ_NOTARIES[0].wallet, approve: true, votedAt: new Date(now.getTime() - 15 * DAY) },
  { agreementId: agreementId("KZ_TRANSFER_VETOED_01"), voter: KZ_NOTARIES[1].wallet, approve: true, votedAt: new Date(now.getTime() - 12 * DAY) },

  // EXPIRED_01: 1 approve + 1 reject (not enough)
  { agreementId: agreementId("KZ_TRANSFER_EXPIRED_01"), voter: KZ_NOTARIES[0].wallet, approve: true, votedAt: new Date(now.getTime() - 20 * DAY) },
  { agreementId: agreementId("KZ_TRANSFER_EXPIRED_01"), voter: KZ_VERIFIERS[1].wallet, approve: false, votedAt: new Date(now.getTime() - 18 * DAY) },
];

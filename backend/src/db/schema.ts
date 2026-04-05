import { pgTable, uuid, text, boolean, timestamp, pgEnum, integer, primaryKey, jsonb } from "drizzle-orm/pg-core";

export const authMethodEnum = pgEnum("auth_method", ["totp", "web3"]);
export const walletTypeEnum = pgEnum("wallet_type", ["custodial", "external"]);

export const reviewStatusEnum = pgEnum("review_status", [
  "pending",
  "approved",
  "rejected",
  "signed_on_chain",
]);

export const roleEnum = pgEnum("role", ["regular", "verifier", "appraiser", "lawyer", "notary", "admin"]);

export const verificationRequests = pgTable("verification_requests", {
  id: uuid("id").primaryKey().defaultRandom(),
  assetId: text("asset_id").notNull(),
  requesterWallet: text("requester_wallet").notNull(),
  verifierWallet: text("verifier_wallet").notNull(),
  status: reviewStatusEnum("status").notNull().default("pending"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const usersCache = pgTable("users_cache", {
  wallet: text("wallet").primaryKey(),
  name: text("name"), // real name — backend-only, never goes on-chain
  nameHash: text("name_hash"), // keccak256(name) — mirrors on-chain
  role: roleEnum("role").notNull().default("regular"),
  createdAt: timestamp("created_at").notNull().defaultNow(), // on-chain creation time (source of truth)
  syncedAt: timestamp("synced_at").notNull().defaultNow(),
});

export const kycAttestations = pgTable(
  "kyc_attestations",
  {
    wallet: text("wallet").notNull(),
    provider: integer("provider").notNull(), // KycProvider enum value
    statusHash: text("status_hash").notNull(),
    verifiedAt: timestamp("verified_at").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    isValid: boolean("is_valid").notNull().default(true),
    syncedAt: timestamp("synced_at").notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.wallet, table.provider] }),
  ],
);

export const apiKeys = pgTable("api_keys", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(), // human-readable label (e.g. "frontend-prod", "mobile-app")
  key: text("key").notNull().unique(), // the actual API key
  expiresAt: timestamp("expires_at").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  lastUsedAt: timestamp("last_used_at"),
});

/** App accounts (Story 1 onboarding / auth). TOTP secret is sensitive — encrypt at rest in production. */
export const accounts = pgTable("accounts", {
  id: uuid("id").primaryKey(),
  email: text("email").notNull().unique(),
  authMethod: authMethodEnum("auth_method").notNull(),
  totpSecret: text("totp_secret"),
  totpVerified: boolean("totp_verified").notNull().default(false),
  walletAddress: text("wallet_address").notNull().unique(),
  walletType: walletTypeEnum("wallet_type").notNull(),
  encryptedSecretKey: text("encrypted_secret_key"), // custodial only; TODO: encrypt via KMS in production
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const accountWallets = pgTable("account_wallets", {
  id: uuid("id").primaryKey().defaultRandom(),
  accountId: uuid("account_id")
    .notNull()
    .references(() => accounts.id, { onDelete: "cascade" }),
  walletAddress: text("wallet_address").notNull().unique(),
  walletType: walletTypeEnum("wallet_type").notNull(),
  encryptedSecretKey: text("encrypted_secret_key"),
  isPrimary: boolean("is_primary").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const sessions = pgTable("sessions", {
  token: text("token").primaryKey(),
  accountId: uuid("account_id")
    .notNull()
    .references(() => accounts.id, { onDelete: "cascade" }),
  walletAddress: text("wallet_address").notNull(),
  connectedCluster: text("connected_cluster"),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const activeVotings = pgTable("active_votings", {
  agreementId: text("agreement_id").primaryKey(),
  assetId: text("asset_id").notNull(),
  assetOwner: text("asset_owner").notNull(),
  proposedRecipient: text("proposed_recipient").notNull(),
  reason: text("reason").notNull(), // incapacitation | court_order
  votingEnd: timestamp("voting_end").notNull(),
  minVoters: integer("min_voters").notNull(),
  approvalCount: integer("approval_count").notNull().default(0),
  rejectionCount: integer("rejection_count").notNull().default(0),
  totalVotes: integer("total_votes").notNull().default(0),
  eligibleVoters: jsonb("eligible_voters").$type<string[]>().notNull().default([]),
  syncedAt: timestamp("synced_at").notNull().defaultNow(),
});

const DEFAULT_CLUSTERS = ["mainnet-beta", "devnet", "testnet"] as const;

export function inferSolanaClusterFromRpcUrl(rpcUrl: string): string {
  const u = rpcUrl.toLowerCase();
  if (u.includes("mainnet")) return "mainnet-beta";
  if (u.includes("testnet")) return "testnet";
  if (u.includes("devnet")) return "devnet";
  return "devnet";
}

export const config = {
  port: Number(process.env.PORT ?? 3000),
  apiKey: process.env.API_KEY ?? "dev-api-key-change-me",
  onlyMock: process.env.ONLY_MOCK !== "false", // true by default
  solanaRpcUrl: process.env.SOLANA_RPC_URL ?? "https://api.devnet.solana.com",
  /** Clusters the product allows for wallet/session binding (comma-separated override). */
  supportedSolanaClusters: (process.env.SUPPORTED_SOLANA_CLUSTERS ?? DEFAULT_CLUSTERS.join(","))
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
  /** TTL for wallet sign-in challenges (ms). */
  walletChallengeTtlMs: Number(process.env.WALLET_CHALLENGE_TTL_MS ?? 300_000),
  databaseUrl: process.env.DATABASE_URL ?? "postgres://decentraphon:decentraphon@localhost:5434/decentraphon",

  votingSyncInterval: Number(process.env.VOTING_SYNC_INTERVAL ?? 86400) * 1000, // 24h in ms

  cache: {
    ttl: Number(process.env.CACHE_TTL ?? 900) * 1000, // 15 min in ms
    ttlToday: Number(process.env.CACHE_TTL_TODAY ?? 60) * 1000, // 1 min in ms
  },

  adminEmails: (process.env.ADMIN_EMAILS ?? "")
    .split(",").map((s) => s.trim()).filter(Boolean),

  oracleKeyPath: process.env.ORACLE_KEY_PATH ?? "~/.config/solana/id.json",

  programs: {
    identity: process.env.IDENTITY_PROGRAM_ID ?? "CYJDSpMy39pSNgWs9YFeoqbLXuMC8LLg8mrD8DJdTPox",
    assetRegistry: process.env.ASSET_REGISTRY_PROGRAM_ID ?? "6f5MvzPmBw9n9dTvX6UWMVHAYPwtPjbjUwKytKRdo1jR",
    agreement: process.env.AGREEMENT_PROGRAM_ID ?? "8ig4EgecyogWmQDreFhL1oSy1K1xMqsoezmcwyNYdCxJ",
    validation: process.env.VALIDATION_PROGRAM_ID ?? "7yqgQojYbMyEFH8zxbvccBXk63y6T9tuuzWHyKYsE4Y6",
    execution: process.env.EXECUTION_PROGRAM_ID ?? "AXFHheQf3zTJpkaPn9VbisZGi5qrMnZSvMDUhFHo8gxr",
    router: process.env.ROUTER_PROGRAM_ID ?? "EncUKRwbJNy2f9qfMi4xt6SLYppd3GvFNoiEuDpXCUQf",
    appraisal: process.env.APPRAISAL_PROGRAM_ID ?? "4rLXmheTf9CnG5Y4wwXVoP8YqYcZzDtxhaHsUHCcaDXT",
    vault: process.env.VAULT_PROGRAM_ID ?? "8w9roRkdTZiTQNcvsgSdfpnvKeUJjQXkusABNw7rriQL",
    auction: process.env.AUCTION_PROGRAM_ID ?? "2QNKfqto6ZmAGXucB7adRyxKqGRapF9saUnzNqMPP3zP",
    complianceOnChain: process.env.COMPLIANCE_PROGRAM_ID ?? "7ggxMtoTYgPkFivePaJuj2XJE4yT7Ko5tTcGW1u55F2n",
    market: process.env.MARKET_PROGRAM_ID ?? "GzvNK4NGR9pRxa9obAdenGEu9wws2bF8ZhsrHrhRYuRN",
  },
};

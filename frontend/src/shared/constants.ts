export const SOLANA_PROGRAM_IDS = {
  router: "EncUKRwbJNy2f9qfMi4xt6SLYppd3GvFNoiEuDpXCUQf",
  identity: "CYJDSpMy39pSNgWs9YFeoqbLXuMC8LLg8mrD8DJdTPox",
  assetRegistry: "6f5MvzPmBw9n9dTvX6UWMVHAYPwtPjbjUwKytKRdo1jR",
  validation: "7yqgQojYbMyEFH8zxbvccBXk63y6T9tuuzWHyKYsE4Y6",
  agreement: "8ig4EgecyogWmQDreFhL1oSy1K1xMqsoezmcwyNYdCxJ",
  execution: "AXFHheQf3zTJpkaPn9VbisZGi5qrMnZSvMDUhFHo8gxr",
} as const;

export const API_BASE_URL =
  typeof window !== "undefined"
    ? "" // browser: use relative URLs → Next.js rewrite proxies to backend
    : (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000");

export const SOLANA_RPC_URL =
  process.env.NEXT_PUBLIC_SOLANA_RPC_URL ?? "https://api.devnet.solana.com";

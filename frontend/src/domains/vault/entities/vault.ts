export type VaultStatus = "active" | "buyout_proposed" | "dissolved";

export interface Vault {
  assetId: string;
  owner: string;
  fractionMint: string;
  totalSupply: number;
  tokenPriceLamports: number;
  status: VaultStatus;
  createdAt: string;
}

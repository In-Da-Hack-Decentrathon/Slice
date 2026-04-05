import type { VaultStatus } from "../../../shared/types";

export interface Vault {
  assetId: string;
  owner: string;
  fractionMint: string;
  totalSupply: number;
  tokenPriceLamports: number;
  status: VaultStatus;
  createdAt: Date;
}

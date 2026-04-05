import type { Vault } from "../entities/vault";
import type { VaultStatus } from "../../../shared/types";
import type { PaginationParams } from "../../../shared/pagination";

export interface IVaultRepository {
  findByAssetId(assetId: string): Promise<Vault | null>;
  findAll(filter?: { status?: VaultStatus }, pagination?: PaginationParams): Promise<{ vaults: Vault[]; total: number }>;
  initializeVault(assetId: string, totalSupply: number): Promise<Vault>;
  dissolveVault(assetId: string): Promise<void>;
}

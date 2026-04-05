import type { IVaultRepository } from "../repositories/vault.repository";
import type { Vault } from "../entities/vault";
import type { VaultStatus } from "../../../shared/types";
import { NotFoundError } from "../../../shared/errors";
import type { PaginationParams, PaginatedResult } from "../../../shared/pagination";

export class VaultService {
  constructor(private repo: IVaultRepository) {}

  async getVault(assetId: string): Promise<Vault> {
    const vault = await this.repo.findByAssetId(assetId);
    if (!vault) throw new NotFoundError("Vault", assetId);
    return vault;
  }

  async initializeVault(assetId: string, totalSupply: number): Promise<Vault> {
    return this.repo.initializeVault(assetId, totalSupply);
  }

  async dissolveVault(assetId: string): Promise<void> {
    await this.repo.dissolveVault(assetId);
  }

  async listVaults(
    filter?: { status?: VaultStatus },
    pagination?: PaginationParams,
  ): Promise<PaginatedResult<Vault>> {
    const { vaults, total } = await this.repo.findAll(filter, pagination);
    return {
      items: vaults,
      total,
      limit: pagination?.limit ?? total,
      offset: pagination?.offset ?? 0,
      hasMore: pagination ? pagination.offset + pagination.limit < total : false,
    };
  }
}

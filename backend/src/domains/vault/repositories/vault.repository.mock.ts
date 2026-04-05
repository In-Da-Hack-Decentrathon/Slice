import type { IVaultRepository } from "./vault.repository";
import type { Vault } from "../entities/vault";
import { VaultStatus } from "../../../shared/types";
import { NotFoundError } from "../../../shared/errors";
import { type PaginationParams, sortByDate, paginate } from "../../../shared/pagination";

export class InMemoryVaultRepository implements IVaultRepository {
  private vaults = new Map<string, Vault>();

  async findByAssetId(assetId: string): Promise<Vault | null> {
    return this.vaults.get(assetId) ?? null;
  }

  async findAll(
    filter?: { status?: VaultStatus },
    pagination?: PaginationParams,
  ): Promise<{ vaults: Vault[]; total: number }> {
    let vaults = Array.from(this.vaults.values());
    if (filter?.status) {
      vaults = vaults.filter((v) => v.status === filter.status);
    }
    const sorted = sortByDate(vaults, "createdAt", pagination?.sortOrder ?? "desc");
    if (!pagination) return { vaults: sorted, total: sorted.length };
    const result = paginate(sorted, pagination);
    return { vaults: result.items, total: result.total };
  }

  async initializeVault(assetId: string, totalSupply: number): Promise<Vault> {
    const vault: Vault = {
      assetId,
      owner: "mock-owner-wallet",
      fractionMint: `fraction-mint-${assetId.slice(0, 8)}`,
      totalSupply,
      tokenPriceLamports: 0,
      status: VaultStatus.Active,
      createdAt: new Date(),
    };
    this.vaults.set(assetId, vault);
    return vault;
  }

  /** Directly insert a pre-built vault (for seeding). */
  seed(vault: Vault): void {
    this.vaults.set(vault.assetId, { ...vault });
  }

  async dissolveVault(assetId: string): Promise<void> {
    const vault = this.vaults.get(assetId);
    if (!vault) throw new NotFoundError("Vault", assetId);
    vault.status = VaultStatus.Dissolved;
  }
}

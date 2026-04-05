import type { AssetListFilter, IAssetRepository } from "./asset.repository";
import type { Asset } from "../entities/asset";
import type { AssetVerification } from "../entities/asset-verification";
import type { AssetStatus } from "../../../shared/types";
import type { PaginationParams } from "../../../shared/pagination";
import { sortByDate } from "../../../shared/pagination";

export class InMemoryAssetRepository implements IAssetRepository {
  private assets = new Map<string, Asset>();
  private verifications = new Map<string, AssetVerification[]>();

  async save(asset: Asset): Promise<void> {
    this.assets.set(asset.assetId, { ...asset });
  }

  async findById(assetId: string): Promise<Asset | null> {
    return this.assets.get(assetId) ?? null;
  }

  async findByDefinitionId(definitionId: string): Promise<Asset | null> {
    return [...this.assets.values()].find((a) => a.definitionId === definitionId) ?? null;
  }

  async findAll(filter?: AssetListFilter, pagination?: PaginationParams): Promise<{ assets: Asset[]; total: number }> {
    let list = [...this.assets.values()];
    if (filter?.ownerWallet) {
      list = list.filter((a) => a.currentOwner === filter.ownerWallet);
    }
    if (filter?.publicationStatus) {
      list = list.filter((a) => a.publicationStatus === filter.publicationStatus);
    }
    if (filter?.status) {
      list = list.filter((a) => a.status === filter.status);
    }
    if (filter?.search) {
      const search = filter.search.toLowerCase();
      list = list.filter(
        (a) =>
          a.description.toLowerCase().includes(search) ||
          a.assetId.toLowerCase().includes(search),
      );
    }
    const sorted = sortByDate(list, "createdAt", pagination?.sortOrder ?? "desc");
    if (!pagination) {
      return { assets: sorted, total: sorted.length };
    }
    const total = sorted.length;
    const items = sorted.slice(pagination.offset, pagination.offset + pagination.limit);
    return { assets: items, total };
  }

  async findByOwner(wallet: string): Promise<Asset[]> {
    return [...this.assets.values()].filter((a) => a.currentOwner === wallet);
  }

  async findByStatus(status: AssetStatus): Promise<Asset[]> {
    return [...this.assets.values()].filter((a) => a.status === status);
  }

  async updateStatus(assetId: string, status: AssetStatus): Promise<void> {
    const asset = this.assets.get(assetId);
    if (asset) {
      asset.status = status;
      asset.updatedAt = new Date();
    }
  }

  async incrementVerificationCount(assetId: string): Promise<number> {
    const asset = this.assets.get(assetId);
    if (asset) {
      asset.verificationCount += 1;
      asset.updatedAt = new Date();
      return asset.verificationCount;
    }
    return 0;
  }

  async addVerification(verification: AssetVerification): Promise<void> {
    const list = this.verifications.get(verification.assetId) ?? [];
    list.push({ ...verification });
    this.verifications.set(verification.assetId, list);
  }

  async getVerifications(assetId: string): Promise<AssetVerification[]> {
    return this.verifications.get(assetId) ?? [];
  }
}

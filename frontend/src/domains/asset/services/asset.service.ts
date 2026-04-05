import type { Asset, VerificationRequest } from "../entities/asset";
import type { AssetRepository, CreateAssetInput } from "../repositories/asset.repository";

export class AssetService {
  constructor(private readonly repository: AssetRepository) {}

  async getAssetsByOwner(wallet: string): Promise<Asset[]> {
    return this.repository.getByOwner(wallet);
  }

  async getAssetById(id: string): Promise<Asset> {
    return this.repository.getById(id);
  }

  async getPendingAssets(): Promise<Asset[]> {
    return this.repository.getPending();
  }

  async getMyReviews(wallet: string): Promise<VerificationRequest[]> {
    return this.repository.getMyReviews(wallet);
  }

  isAssetVerified(asset: Asset): boolean {
    return asset.status === "verified";
  }

  canAssetBeTraded(asset: Asset): boolean {
    return asset.status === "verified";
  }

  async createAsset(data: CreateAssetInput) {
    return this.repository.create(data);
  }
}

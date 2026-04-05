import type { Asset } from "../entities/asset";
import type { AssetVerification } from "../entities/asset-verification";
import type { AssetStatus, PublicationStatus } from "../../../shared/types";
import type { PaginationParams } from "../../../shared/pagination";

export interface AssetListFilter {
  ownerWallet?: string;
  publicationStatus?: PublicationStatus;
  status?: AssetStatus;
  search?: string;
}

export interface IAssetRepository {
  save(asset: Asset): Promise<void>;
  findById(assetId: string): Promise<Asset | null>;
  findByDefinitionId(definitionId: string): Promise<Asset | null>;
  findAll(filter?: AssetListFilter, pagination?: PaginationParams): Promise<{ assets: Asset[]; total: number }>;
  findByOwner(wallet: string): Promise<Asset[]>;
  findByStatus(status: AssetStatus): Promise<Asset[]>;
  updateStatus(assetId: string, status: AssetStatus): Promise<void>;
  incrementVerificationCount(assetId: string): Promise<number>;
  addVerification(verification: AssetVerification): Promise<void>;
  getVerifications(assetId: string): Promise<AssetVerification[]>;
}

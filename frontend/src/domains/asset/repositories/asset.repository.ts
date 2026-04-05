import { api } from "@/lib/api/client";
import type { Asset, AssetStatus, AssetVerification, VerificationRequest } from "../entities/asset";
import type { PaginatedResponse, PaginationParams } from "@/shared/types";

export interface CreateAssetInput {
  assetId?: string;
  description: string;
  ownerWallet: string;
  verifierWallets: string[];
  verificationThreshold: number;
  publicationStatus?: "draft" | "published";
  photos?: string[];
  characteristics?: Record<string, string>;
}

export interface ReviewInput {
  action: "approve" | "reject";
  notes?: string;
}

export interface VerifyAssetInput {
  assetId: string;
  verifierWallet: string;
  verifierNameHash: string;
  publicKeyUsed: string;
  signature: string;
}

export interface ListAssetsParams extends PaginationParams {
  ownerWallet?: string;
  publicationStatus?: "draft" | "published";
  status?: AssetStatus;
  search?: string;
}

export interface AssetRepository {
  create(data: CreateAssetInput): Promise<{ asset: Asset; verificationRequests: VerificationRequest[] }>;
  listPaginated(params?: ListAssetsParams): Promise<PaginatedResponse<Asset>>;
  /** @deprecated Use listPaginated for new code */
  list(params?: ListAssetsParams): Promise<Asset[]>;
  getById(assetId: string): Promise<Asset>;
  publish(assetId: string): Promise<Asset>;
  getPending(): Promise<Asset[]>;
  getByOwner(wallet: string): Promise<Asset[]>;
  getVerifications(assetId: string): Promise<{ verifications: AssetVerification[]; requests: VerificationRequest[] }>;
  getMyReviews(wallet: string): Promise<VerificationRequest[]>;
  review(requestId: string, input: ReviewInput): Promise<VerificationRequest>;
  verify(input: VerifyAssetInput): Promise<{ asset: Asset }>;
  addPhotos(assetId: string, urls: string[]): Promise<Asset>;
  updateCharacteristics(assetId: string, characteristics: Record<string, string>): Promise<Asset>;
  createWithFiles(data: CreateAssetInput, files: File[], fileKeys: string[]): Promise<{ asset: Asset; verificationRequests: VerificationRequest[] }>;
  uploadDocuments(assetId: string, file: File, key: string): Promise<Asset>;
}

export const assetRepository: AssetRepository = {
  async create(data) {
    return api.post("/api/v1/assets/create", data);
  },
  async listPaginated(params) {
    return api.getPaginated("/api/v1/assets", params);
  },
  async list(params) {
    const query = new URLSearchParams();
    if (params?.ownerWallet) query.set("ownerWallet", params.ownerWallet);
    if (params?.publicationStatus) query.set("publicationStatus", params.publicationStatus);
    if (params?.status) query.set("status", params.status);
    if (params?.search) query.set("search", params.search);
    const qs = query.toString();
    return api.get(`/api/v1/assets${qs ? `?${qs}` : ""}`);
  },
  async getById(assetId) {
    return api.get(`/api/v1/assets/${encodeURIComponent(assetId)}`);
  },
  async publish(assetId) {
    return api.post(`/api/v1/assets/${encodeURIComponent(assetId)}/publish`);
  },
  async getPending() {
    return api.get("/api/v1/assets/pending");
  },
  async getByOwner(wallet) {
    return api.get(`/api/v1/assets/by-owner/${encodeURIComponent(wallet)}`);
  },
  async getVerifications(assetId) {
    return api.get(`/api/v1/assets/${encodeURIComponent(assetId)}/verifications`);
  },
  async getMyReviews(wallet) {
    return api.get(`/api/v1/assets/my-reviews?wallet=${encodeURIComponent(wallet)}`);
  },
  async review(requestId, input) {
    return api.post(`/api/v1/assets/${encodeURIComponent(requestId)}/review`, input);
  },
  async verify(input) {
    return api.post("/api/v1/assets/verify", input);
  },
  async addPhotos(assetId, urls) {
    return api.post(`/api/v1/assets/${encodeURIComponent(assetId)}/photos`, { urls });
  },
  async updateCharacteristics(assetId, characteristics) {
    return api.patch(`/api/v1/assets/${encodeURIComponent(assetId)}/characteristics`, { characteristics });
  },
  async createWithFiles(data, files, fileKeys) {
    const fd = new FormData();
    fd.append("description", data.description);
    fd.append("ownerWallet", data.ownerWallet);
    fd.append("verificationThreshold", String(data.verificationThreshold));
    fd.append("verifierWallets", JSON.stringify(data.verifierWallets));
    if (data.assetId) fd.append("assetId", data.assetId);
    if (data.publicationStatus) fd.append("publicationStatus", data.publicationStatus);
    if (data.photos) fd.append("photos", JSON.stringify(data.photos));
    if (data.characteristics) fd.append("characteristics", JSON.stringify(data.characteristics));
    fd.append("fileKeys", JSON.stringify(fileKeys));
    for (const file of files) {
      fd.append("files", file);
    }
    return api.postFormData("/api/v1/assets/create", fd);
  },
  async uploadDocuments(assetId, file, key) {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("key", key);
    return api.postFormData(`/api/v1/assets/${encodeURIComponent(assetId)}/documents/upload`, fd);
  },
};

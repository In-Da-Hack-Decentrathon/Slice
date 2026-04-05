import type { AssetRepository } from "./asset.repository";
import type { Asset, AssetVerification, VerificationRequest } from "../entities/asset";

export const mockAssets: Asset[] = [
  {
    assetId: "asset-001",
    definitionId: "def-001",
    description: "3-комнатная квартира, 95 м², Almaty, Bostandyk, ул. Абая 150",
    currentOwner: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
    originalOwner: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
    status: "verified",
    publicationStatus: "published",
    photos: [
      "https://picsum.photos/seed/apt_almaty_01_0/800/600",
      "https://picsum.photos/seed/apt_almaty_01_1/800/600",
      "https://picsum.photos/seed/apt_almaty_01_2/800/600",
    ],
    characteristics: {
      type: "apartment",
      city: "Almaty",
      area_m2: "95",
      rooms: "3",
      floor: "7",
      year: "2021",
    },
    verificationCount: 3,
    verificationThreshold: 3,
    createdAt: "2026-03-25T10:00:00Z",
    updatedAt: "2026-03-26T14:00:00Z",
  },
  {
    assetId: "asset-002",
    definitionId: "def-002",
    description: "Земельный участок, 12 соток, Astana, Esil район",
    currentOwner: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
    originalOwner: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
    status: "pending_verification",
    publicationStatus: "published",
    photos: [
      "https://picsum.photos/seed/land_astana_01/800/600",
    ],
    characteristics: {
      type: "land",
      city: "Astana",
      area_m2: "1200",
    },
    verificationCount: 1,
    verificationThreshold: 2,
    createdAt: "2026-03-27T08:00:00Z",
    updatedAt: "2026-03-27T08:00:00Z",
  },
  {
    assetId: "asset-003",
    definitionId: "def-003",
    description: "Toyota Camry 70, 2023, VIN: XW7BF4FK0PS123456",
    currentOwner: "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM",
    originalOwner: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
    status: "locked_in_contract",
    publicationStatus: "published",
    photos: [
      "https://picsum.photos/seed/car_camry_01/800/600",
      "https://picsum.photos/seed/car_camry_02/800/600",
    ],
    characteristics: {
      type: "vehicle",
      make: "Toyota",
      model: "Camry 70",
      year: "2023",
      VIN: "XW7BF4FK0PS123456",
      city: "Almaty",
    },
    verificationCount: 2,
    verificationThreshold: 2,
    createdAt: "2026-03-20T12:00:00Z",
    updatedAt: "2026-03-28T09:00:00Z",
  },
];

export const mockVerifications: AssetVerification[] = [
  {
    assetId: "asset-001",
    verifierWallet: "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM",
    verifierNameHash: "0xabc123",
    publicKeyUsed: "0xdef456",
    signature: "0xsig1",
    index: 0,
    createdAt: "2026-03-25T12:00:00Z",
  },
  {
    assetId: "asset-001",
    verifierWallet: "6f5MvzPmBw9n9dTvX6UWMVHAYPwtPjbjUwKytKRdo1jR",
    verifierNameHash: "0xabc456",
    publicKeyUsed: "0xdef789",
    signature: "0xsig2",
    index: 1,
    createdAt: "2026-03-26T10:00:00Z",
  },
];

export const mockReviews: VerificationRequest[] = [
  {
    id: "review-001",
    assetId: "asset-002",
    requesterWallet: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
    verifierWallet: "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM",
    status: "pending",
    notes: null,
    createdAt: "2026-03-27T08:00:00Z",
    updatedAt: "2026-03-27T08:00:00Z",
  },
  {
    id: "review-002",
    assetId: "asset-001",
    requesterWallet: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
    verifierWallet: "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM",
    status: "signed_on_chain",
    notes: "Documents verified successfully",
    createdAt: "2026-03-25T11:00:00Z",
    updatedAt: "2026-03-25T12:00:00Z",
  },
];

export function createMockAssetRepository(): AssetRepository {
  return {
    async listPaginated() {
      return { data: mockAssets, pagination: { total: mockAssets.length, limit: 20, offset: 0, hasMore: false } };
    },
    async create(data) {
      const asset: Asset = {
        assetId: data.assetId ?? crypto.randomUUID(),
        definitionId: crypto.randomUUID(),
        description: data.description,
        currentOwner: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
        originalOwner: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
        status: "pending_verification",
        publicationStatus: "published",
        photos: data.photos ?? [],
        characteristics: data.characteristics ?? {},
        verificationCount: 0,
        verificationThreshold: data.verificationThreshold,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      return { asset, verificationRequests: [] };
    },
    async list(params) {
      let result = [...mockAssets];
      if (params?.ownerWallet) result = result.filter((a) => a.currentOwner === params.ownerWallet);
      if (params?.publicationStatus) result = result.filter((a) => a.publicationStatus === params.publicationStatus);
      return result;
    },
    async getById(assetId) {
      const asset = mockAssets.find((a) => a.assetId === assetId);
      if (!asset) throw new Error(`Asset not found: ${assetId}`);
      return asset;
    },
    async publish(assetId) {
      const asset = mockAssets.find((a) => a.assetId === assetId);
      if (!asset) throw new Error(`Asset not found: ${assetId}`);
      return { ...asset, publicationStatus: "published" as const };
    },
    async getPending() {
      return mockAssets.filter((a) => a.status === "pending_verification");
    },
    async getByOwner(wallet) {
      return mockAssets.filter((a) => a.currentOwner === wallet);
    },
    async getVerifications(assetId) {
      return {
        verifications: mockVerifications.filter((v) => v.assetId === assetId),
        requests: mockReviews.filter((r) => r.assetId === assetId),
      };
    },
    async getMyReviews() {
      return mockReviews;
    },
    async review(requestId, input) {
      const review = mockReviews.find((r) => r.id === requestId);
      if (!review) throw new Error(`Review not found: ${requestId}`);
      return { ...review, status: input.action === "approve" ? "approved" as const : "rejected" as const };
    },
    async verify() {
      return { asset: mockAssets[0]! };
    },
    async addPhotos(assetId) {
      const asset = mockAssets.find((a) => a.assetId === assetId);
      if (!asset) throw new Error(`Asset not found: ${assetId}`);
      return asset;
    },
    async updateCharacteristics(assetId) {
      const asset = mockAssets.find((a) => a.assetId === assetId);
      if (!asset) throw new Error(`Asset not found: ${assetId}`);
      return asset;
    },
    async createWithFiles(data) {
      const asset: Asset = {
        assetId: data.assetId ?? crypto.randomUUID(),
        definitionId: crypto.randomUUID(),
        description: data.description,
        currentOwner: data.ownerWallet,
        originalOwner: data.ownerWallet,
        status: "pending_verification",
        publicationStatus: "published",
        photos: data.photos ?? [],
        characteristics: data.characteristics ?? {},
        verificationCount: 0,
        verificationThreshold: data.verificationThreshold,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      return { asset, verificationRequests: [] };
    },
    async uploadDocuments(assetId) {
      const asset = mockAssets.find((a) => a.assetId === assetId);
      if (!asset) throw new Error(`Asset not found: ${assetId}`);
      return asset;
    },
  };
}

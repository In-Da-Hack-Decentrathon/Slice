import { describe, it, expect, beforeEach } from "vitest";
import { AssetService } from "./asset.service";
import { createMockAssetRepository } from "../repositories/asset.repository.mock";

describe("AssetService", () => {
  let service: AssetService;

  beforeEach(() => {
    service = new AssetService(createMockAssetRepository());
  });

  describe("getAssetsByOwner", () => {
    it("returns assets for owner", async () => {
      const assets = await service.getAssetsByOwner(
        "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU"
      );
      expect(assets.length).toBeGreaterThan(0);
    });

    it("returns empty for unknown wallet", async () => {
      const assets = await service.getAssetsByOwner("unknown");
      expect(assets).toHaveLength(0);
    });
  });

  describe("getAssetById", () => {
    it("returns asset by id", async () => {
      const asset = await service.getAssetById("asset-001");
      expect(asset.assetId).toBe("asset-001");
    });

    it("throws for non-existent asset", async () => {
      await expect(service.getAssetById("non-existent")).rejects.toThrow();
    });
  });

  describe("getPendingAssets", () => {
    it("returns only pending assets", async () => {
      const assets = await service.getPendingAssets();
      for (const asset of assets) {
        expect(asset.status).toBe("pending_verification");
      }
    });
  });

  describe("isAssetVerified", () => {
    it("returns true for verified asset", async () => {
      const asset = await service.getAssetById("asset-001");
      expect(service.isAssetVerified(asset)).toBe(true);
    });

    it("returns false for pending asset", async () => {
      const asset = await service.getAssetById("asset-002");
      expect(service.isAssetVerified(asset)).toBe(false);
    });
  });

  describe("canAssetBeTraded", () => {
    it("returns true for verified", async () => {
      const asset = await service.getAssetById("asset-001");
      expect(service.canAssetBeTraded(asset)).toBe(true);
    });

    it("returns false for locked", async () => {
      const asset = await service.getAssetById("asset-003");
      expect(service.canAssetBeTraded(asset)).toBe(false);
    });
  });

  describe("createAsset", () => {
    it("creates a new asset", async () => {
      const result = await service.createAsset({
        assetId: "new-asset",
        description: "Test asset",
        ownerWallet: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
        verifierWallets: ["wallet1"],
        verificationThreshold: 1,
      });
      expect(result.asset.assetId).toBe("new-asset");
      expect(result.asset.status).toBe("pending_verification");
    });
  });

  describe("getMyReviews", () => {
    it("returns reviews", async () => {
      const reviews = await service.getMyReviews("9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM");
      expect(reviews.length).toBeGreaterThan(0);
    });
  });
});

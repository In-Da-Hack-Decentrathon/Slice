import { describe, test, expect, beforeEach } from "bun:test";
import { AssetService } from "./asset.service";
import { InMemoryAssetRepository } from "../repositories/asset.repository.mock";
import { InMemoryVerificationRequestRepository } from "../repositories/verification-request.repository.mock";
import { AssetStatus, PublicationStatus, ReviewStatus } from "../../../shared/types";
import { ConflictError, FieldValidationError, NotFoundError } from "../../../shared/errors";

describe("AssetService", () => {
  let service: AssetService;
  let assetRepo: InMemoryAssetRepository;
  let vrRepo: InMemoryVerificationRequestRepository;

  beforeEach(() => {
    assetRepo = new InMemoryAssetRepository();
    vrRepo = new InMemoryVerificationRequestRepository();
    service = new AssetService(assetRepo, vrRepo);
  });

  describe("createAsset", () => {
    test("creates asset with PENDING status and assigns verifiers", async () => {
      const result = await service.createAsset({
        assetId: "a1",
        description: "Test asset",
        ownerWallet: "owner1",
        verificationThreshold: 2,
        verifierWallets: ["v1", "v2"],
      });

      expect(result.asset.status).toBe(AssetStatus.PendingVerification);
      expect(result.asset.publicationStatus).toBe(PublicationStatus.Published);
      expect(result.asset.verificationThreshold).toBe(2);
      expect(result.verificationRequests).toHaveLength(2);
      expect(result.verificationRequests[0].verifierWallet).toBe("v1");
      expect(result.verificationRequests[0].status).toBe(ReviewStatus.Pending);
    });

    test("throws if no verifiers provided", async () => {
      expect(
        service.createAsset({
          assetId: "a1",
          description: "Test",
          ownerWallet: "owner1",
          verificationThreshold: 1,
          verifierWallets: [],
        }),
      ).rejects.toBeInstanceOf(FieldValidationError);
    });

    test("generates UUID assetId when omitted", async () => {
      const result = await service.createAsset({
        description: "No client id",
        ownerWallet: "owner1",
        verificationThreshold: 1,
        verifierWallets: ["v1"],
      });
      expect(result.asset.assetId).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
      );
      expect(result.asset.definitionId).toBe(result.asset.assetId);
    });

    test("uses distinct definitionId when custom assetId provided", async () => {
      const result = await service.createAsset({
        assetId: "my-onchain-slug",
        description: "Test",
        ownerWallet: "owner1",
        verificationThreshold: 1,
        verifierWallets: ["v1"],
      });
      expect(result.asset.assetId).toBe("my-onchain-slug");
      expect(result.asset.definitionId).not.toBe("my-onchain-slug");
      const byDef = await service.getAsset(result.asset.definitionId);
      expect(byDef.assetId).toBe("my-onchain-slug");
    });

    test("rejects duplicate assetId", async () => {
      await service.createAsset({
        assetId: "dup",
        description: "First",
        ownerWallet: "o1",
        verificationThreshold: 1,
        verifierWallets: ["v1"],
      });
      expect(
        service.createAsset({
          assetId: "dup",
          description: "Second",
          ownerWallet: "o2",
          verificationThreshold: 1,
          verifierWallets: ["v1"],
        }),
      ).rejects.toBeInstanceOf(ConflictError);
    });

    test("draft publicationStatus is persisted", async () => {
      const { asset } = await service.createAsset({
        assetId: "draft1",
        description: "Draft asset",
        ownerWallet: "o1",
        verificationThreshold: 1,
        verifierWallets: ["v1"],
        publicationStatus: PublicationStatus.Draft,
      });
      expect(asset.publicationStatus).toBe(PublicationStatus.Draft);
      const loaded = await service.getAsset("draft1");
      expect(loaded.publicationStatus).toBe(PublicationStatus.Draft);
    });
  });

  describe("listAssets", () => {
    test("lists all assets with optional filters", async () => {
      await service.createAsset({
        assetId: "a1",
        description: "One",
        ownerWallet: "alice",
        verificationThreshold: 1,
        verifierWallets: ["v1"],
        publicationStatus: PublicationStatus.Draft,
      });
      await service.createAsset({
        assetId: "a2",
        description: "Two",
        ownerWallet: "bob",
        verificationThreshold: 1,
        verifierWallets: ["v1"],
        publicationStatus: PublicationStatus.Published,
      });
      expect((await service.listAssets()).items.length).toBe(2);
      expect((await service.listAssets({ ownerWallet: "alice" })).items.length).toBe(1);
      expect((await service.listAssets({ publicationStatus: PublicationStatus.Draft })).items.length).toBe(1);
    });
  });

  describe("publishAsset", () => {
    test("promotes draft to published", async () => {
      const { asset } = await service.createAsset({
        assetId: "pub1",
        description: "X",
        ownerWallet: "o1",
        verificationThreshold: 1,
        verifierWallets: ["v1"],
        publicationStatus: PublicationStatus.Draft,
      });
      expect(asset.publicationStatus).toBe(PublicationStatus.Draft);
      const next = await service.publishAsset("pub1");
      expect(next.publicationStatus).toBe(PublicationStatus.Published);
    });
  });

  describe("getAsset", () => {
    test("returns asset with verification progress", async () => {
      await service.createAsset({
        assetId: "a1",
        description: "Test",
        ownerWallet: "owner1",
        verificationThreshold: 2,
        verifierWallets: ["v1"],
      });

      const asset = await service.getAsset("a1");
      expect(asset.assetId).toBe("a1");
      expect(asset.verificationCount).toBe(0);
      expect(asset.verificationThreshold).toBe(2);
    });

    test("throws NotFoundError for unknown asset", async () => {
      expect(service.getAsset("unknown")).rejects.toBeInstanceOf(NotFoundError);
    });
  });

  describe("getAssetsByOwner", () => {
    test("returns assets owned by wallet", async () => {
      await service.createAsset({
        assetId: "a1",
        description: "Test 1",
        ownerWallet: "owner1",
        verificationThreshold: 1,
        verifierWallets: ["v1"],
      });
      await service.createAsset({
        assetId: "a2",
        description: "Test 2",
        ownerWallet: "owner2",
        verificationThreshold: 1,
        verifierWallets: ["v1"],
      });

      const assets = await service.getAssetsByOwner("owner1");
      expect(assets).toHaveLength(1);
      expect(assets[0].assetId).toBe("a1");
    });
  });

  describe("getPendingAssets", () => {
    test("returns only pending assets", async () => {
      await service.createAsset({
        assetId: "a1",
        description: "Pending",
        ownerWallet: "owner1",
        verificationThreshold: 1,
        verifierWallets: ["v1"],
      });

      const pending = await service.getPendingAssets();
      expect(pending).toHaveLength(1);
    });
  });

  describe("getMyReviews", () => {
    test("returns verification requests for verifier", async () => {
      await service.createAsset({
        assetId: "a1",
        description: "Test",
        ownerWallet: "owner1",
        verificationThreshold: 2,
        verifierWallets: ["v1", "v2"],
      });

      const reviews = await service.getMyReviews("v1");
      expect(reviews).toHaveLength(1);
      expect(reviews[0].assetId).toBe("a1");

      const reviewsV2 = await service.getMyReviews("v2");
      expect(reviewsV2).toHaveLength(1);
    });
  });

  describe("reviewAsset", () => {
    test("approves a verification request", async () => {
      const { verificationRequests } = await service.createAsset({
        assetId: "a1",
        description: "Test",
        ownerWallet: "owner1",
        verificationThreshold: 1,
        verifierWallets: ["v1"],
      });

      const updated = await service.reviewAsset(verificationRequests[0].id, "approve", "Docs OK");
      expect(updated.status).toBe(ReviewStatus.Approved);
      expect(updated.notes).toBe("Docs OK");
    });

    test("rejects a verification request", async () => {
      const { verificationRequests } = await service.createAsset({
        assetId: "a1",
        description: "Test",
        ownerWallet: "owner1",
        verificationThreshold: 1,
        verifierWallets: ["v1"],
      });

      const updated = await service.reviewAsset(verificationRequests[0].id, "reject", "Bad docs");
      expect(updated.status).toBe(ReviewStatus.Rejected);
    });

    test("throws NotFoundError for unknown request", async () => {
      expect(service.reviewAsset("unknown", "approve")).rejects.toBeInstanceOf(NotFoundError);
    });
  });

  describe("verifyAsset", () => {
    test("increments verification count and updates request status", async () => {
      const { verificationRequests } = await service.createAsset({
        assetId: "a1",
        description: "Test",
        ownerWallet: "owner1",
        verificationThreshold: 2,
        verifierWallets: ["v1", "v2"],
      });

      await service.verifyAsset("a1", "v1", "0xhash_v1", "pk1", "sig1");

      const asset = await service.getAsset("a1");
      expect(asset.verificationCount).toBe(1);
      expect(asset.status).toBe(AssetStatus.PendingVerification);
    });

    test("auto-promotes to VERIFIED when threshold met", async () => {
      await service.createAsset({
        assetId: "a1",
        description: "Test",
        ownerWallet: "owner1",
        verificationThreshold: 2,
        verifierWallets: ["v1", "v2"],
      });

      await service.verifyAsset("a1", "v1", "0xhash_v1", "pk1", "sig1");
      await service.verifyAsset("a1", "v2", "0xhash_v2", "pk2", "sig2");

      const asset = await service.getAsset("a1");
      expect(asset.verificationCount).toBe(2);
      expect(asset.status).toBe(AssetStatus.Verified);
    });

    test("throws NotFoundError for unknown asset", async () => {
      expect(service.verifyAsset("unknown", "v1", "0x", "pk", "sig")).rejects.toBeInstanceOf(NotFoundError);
    });
  });

  describe("getVerifications", () => {
    test("returns verification records for asset", async () => {
      await service.createAsset({
        assetId: "a1",
        description: "Test",
        ownerWallet: "owner1",
        verificationThreshold: 2,
        verifierWallets: ["v1"],
      });

      await service.verifyAsset("a1", "v1", "0xhash_v1", "pk1", "sig1");

      const verifications = await service.getVerifications("a1");
      expect(verifications).toHaveLength(1);
      expect(verifications[0].verifierWallet).toBe("v1");
    });
  });
});

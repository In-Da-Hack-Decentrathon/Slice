import type { IAssetRepository } from "../repositories/asset.repository";
import type { IVerificationRequestRepository } from "../repositories/verification-request.repository";
import type { Asset, AssetDocument } from "../entities/asset";
import type { IrysService } from "../../../shared/irys.service";
import type { AssetVerification } from "../entities/asset-verification";
import type { VerificationRequest } from "../entities/verification-request";
import type { AssetListFilter } from "../repositories/asset.repository";
import { AssetStatus, PublicationStatus, ReviewStatus } from "../../../shared/types";
import { ConflictError, FieldValidationError, NotFoundError } from "../../../shared/errors";
import type { PaginationParams, PaginatedResult } from "../../../shared/pagination";

export interface CreateAssetInput {
  /** Optional external/on-chain id; when omitted, a UUID is used for both `assetId` and `definitionId`. */
  assetId?: string;
  description: string;
  ownerWallet: string;
  verificationThreshold: number;
  verifierWallets: string[];
  /** Defaults to `published` for backward compatibility with existing clients. */
  publicationStatus?: PublicationStatus;
  /** Photo URLs (mock S3 or picsum for dev). */
  photos?: string[];
  /** Structured key-value metadata (area, rooms, location, etc.). */
  characteristics?: Record<string, string>;
}

function validateCreateAssetInput(input: CreateAssetInput): void {
  const fields: Record<string, string> = {};

  const description = input.description?.trim() ?? "";
  if (!description) {
    fields.description = "Description is required";
  }

  const ownerWallet = input.ownerWallet?.trim() ?? "";
  if (!ownerWallet) {
    fields.ownerWallet = "Owner wallet is required";
  }

  if (!Number.isInteger(input.verificationThreshold) || input.verificationThreshold < 1) {
    fields.verificationThreshold = "Must be an integer >= 1";
  }

  if (!Array.isArray(input.verifierWallets) || input.verifierWallets.length === 0) {
    fields.verifierWallets = "At least one verifier must be specified";
  } else {
    input.verifierWallets.forEach((w, i) => {
      if (typeof w !== "string" || !w.trim()) {
        fields[`verifierWallets.${i}`] = "Verifier wallet must be a non-empty string";
      }
    });
  }

  if (Object.keys(fields).length > 0) {
    throw new FieldValidationError(fields);
  }
}

export class AssetService {
  constructor(
    private assetRepo: IAssetRepository,
    private vrRepo: IVerificationRequestRepository,
    private irysService?: IrysService,
  ) {}

  async createAsset(input: CreateAssetInput): Promise<{
    asset: Asset;
    verificationRequests: VerificationRequest[];
  }> {
    validateCreateAssetInput(input);

    const definitionId = crypto.randomUUID();
    const trimmedCustomId = input.assetId?.trim();
    const assetId = trimmedCustomId && trimmedCustomId.length > 0 ? trimmedCustomId : definitionId;

    const existing = await this.assetRepo.findById(assetId);
    if (existing) {
      throw new ConflictError(`Asset id already exists: ${assetId}`);
    }

    const publicationStatus = input.publicationStatus ?? PublicationStatus.Published;
    const now = new Date();
    const asset: Asset = {
      definitionId,
      assetId,
      description: input.description.trim(),
      currentOwner: input.ownerWallet.trim(),
      originalOwner: input.ownerWallet.trim(),
      status: AssetStatus.PendingVerification,
      publicationStatus,
      verificationCount: 0,
      verificationThreshold: input.verificationThreshold,
      photos: input.photos ?? [],
      characteristics: input.characteristics ?? {},
      createdAt: now,
      updatedAt: now,
    };

    await this.assetRepo.save(asset);

    const requests: VerificationRequest[] = [];
    for (const verifierWallet of input.verifierWallets) {
      const request: VerificationRequest = {
        id: crypto.randomUUID(),
        assetId,
        requesterWallet: input.ownerWallet.trim(),
        verifierWallet: verifierWallet.trim(),
        status: ReviewStatus.Pending,
        notes: null,
        createdAt: now,
        updatedAt: now,
      };
      await this.vrRepo.save(request);
      requests.push(request);
    }

    return { asset, verificationRequests: requests };
  }

  async resolveAsset(id: string): Promise<Asset> {
    const byAssetId = await this.assetRepo.findById(id);
    if (byAssetId) {
      return byAssetId;
    }
    const byDef = await this.assetRepo.findByDefinitionId(id);
    if (byDef) {
      return byDef;
    }
    throw new NotFoundError("Asset", id);
  }

  async getAsset(id: string): Promise<Asset> {
    return this.resolveAsset(id);
  }

  async listAssets(filter?: AssetListFilter, pagination?: PaginationParams): Promise<PaginatedResult<Asset>> {
    const defaultPag = pagination ?? { limit: 100, offset: 0, sortOrder: "desc" as const };
    const { assets, total } = await this.assetRepo.findAll(filter, defaultPag);
    return {
      items: assets,
      total,
      limit: defaultPag.limit,
      offset: defaultPag.offset,
      hasMore: defaultPag.offset + defaultPag.limit < total,
    };
  }

  async addPhotos(id: string, urls: string[]): Promise<Asset> {
    const asset = await this.resolveAsset(id);
    const next: Asset = {
      ...asset,
      photos: [...(asset.photos ?? []), ...urls],
      updatedAt: new Date(),
    };
    await this.assetRepo.save(next);
    return next;
  }

  async updateCharacteristics(id: string, characteristics: Record<string, string>): Promise<Asset> {
    const asset = await this.resolveAsset(id);
    const next: Asset = {
      ...asset,
      characteristics: { ...(asset.characteristics ?? {}), ...characteristics },
      updatedAt: new Date(),
    };
    await this.assetRepo.save(next);
    return next;
  }

  async uploadDocument(assetId: string, key: string, file: File): Promise<AssetDocument & { gatewayUrl: string }> {
    if (!this.irysService) throw new Error("Irys service not configured");

    const asset = await this.resolveAsset(assetId);
    const buffer = Buffer.from(await file.arrayBuffer());

    this.irysService.validateFile({ size: buffer.length, type: file.type, name: file.name });

    const result = await this.irysService.upload(buffer, file.name, file.type, assetId);

    const doc: AssetDocument = {
      key,
      irysTx: result.irysTx,
      name: result.name,
      mime: result.mime,
      size: result.size,
    };

    // Append to asset documents
    const next: Asset = {
      ...asset,
      documents: [...(asset.documents ?? []), doc],
      updatedAt: new Date(),
    };
    await this.assetRepo.save(next);

    return { ...doc, gatewayUrl: result.gatewayUrl };
  }

  async publishAsset(id: string): Promise<Asset> {
    const asset = await this.resolveAsset(id);
    if (asset.publicationStatus === PublicationStatus.Published) {
      return asset;
    }
    const next: Asset = {
      ...asset,
      publicationStatus: PublicationStatus.Published,
      updatedAt: new Date(),
    };
    await this.assetRepo.save(next);
    return next;
  }

  async getAssetsByOwner(wallet: string): Promise<Asset[]> {
    return this.assetRepo.findByOwner(wallet);
  }

  async getPendingAssets(): Promise<Asset[]> {
    return this.assetRepo.findByStatus(AssetStatus.PendingVerification);
  }

  async getMyReviews(verifierWallet: string, status?: ReviewStatus): Promise<VerificationRequest[]> {
    return this.vrRepo.findByVerifier(verifierWallet, status);
  }

  async reviewAsset(
    requestId: string,
    action: "approve" | "reject",
    notes?: string,
  ): Promise<VerificationRequest> {
    const request = await this.vrRepo.findById(requestId);
    if (!request) {
      throw new NotFoundError("VerificationRequest", requestId);
    }

    const newStatus = action === "approve" ? ReviewStatus.Approved : ReviewStatus.Rejected;
    await this.vrRepo.updateStatus(requestId, newStatus, notes ?? null);

    return {
      ...request,
      status: newStatus,
      notes: notes ?? request.notes,
      updatedAt: new Date(),
    };
  }

  async verifyAsset(
    assetId: string,
    verifierWallet: string,
    verifierNameHash: string,
    publicKeyUsed: string,
    signature: string,
  ): Promise<{ asset: Asset; verification: AssetVerification }> {
    const asset = await this.resolveAsset(assetId);

    const verification: AssetVerification = {
      assetId: asset.assetId,
      verifierWallet,
      verifierNameHash,
      publicKeyUsed,
      signature,
      index: asset.verificationCount,
      createdAt: new Date(),
    };

    await this.assetRepo.addVerification(verification);
    const newCount = await this.assetRepo.incrementVerificationCount(asset.assetId);

    if (newCount >= asset.verificationThreshold) {
      await this.assetRepo.updateStatus(asset.assetId, AssetStatus.Verified);
    }

    // Update verification request status if exists
    const requests = await this.vrRepo.findByVerifier(verifierWallet);
    const matchingRequest = requests.find(
      (r) => r.assetId === asset.assetId && r.status !== ReviewStatus.SignedOnChain,
    );
    if (matchingRequest) {
      await this.vrRepo.updateStatus(matchingRequest.id, ReviewStatus.SignedOnChain);
    }

    const updatedAsset = await this.getAsset(asset.assetId);
    return { asset: updatedAsset, verification };
  }

  async getVerifications(assetId: string): Promise<AssetVerification[]> {
    const asset = await this.resolveAsset(assetId);
    return this.assetRepo.getVerifications(asset.assetId);
  }

  async getVerificationRequests(assetId: string): Promise<VerificationRequest[]> {
    const asset = await this.resolveAsset(assetId);
    return this.vrRepo.findByAssetId(asset.assetId);
  }
}

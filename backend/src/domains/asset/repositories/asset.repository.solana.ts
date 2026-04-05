import { PublicKey } from "@solana/web3.js";
import type { IAssetRepository, AssetListFilter } from "./asset.repository";
import type { Asset } from "../entities/asset";
import type { AssetVerification } from "../entities/asset-verification";
import { AssetStatus, PublicationStatus } from "../../../shared/types";
import type { PaginationParams } from "../../../shared/pagination";
import { sortByDate } from "../../../shared/pagination";
import { getAssetPDA, getAssetVerificationPDA } from "../../../shared/pda";
import { getAssetRegistryProgram, getValidationProgram, getIdentityProgram } from "../../../config/programs";
import { getCustodialKeypair } from "../../../shared/custodial-signer";
import { config } from "../../../config";
import { hexFromU8Array } from "../../../shared/hex";

function onChainStatusToAssetStatus(s: Record<string, unknown>): AssetStatus {
  if ("notaryPreCheck" in s) return AssetStatus.NotaryPreCheck;
  if ("verified" in s) return AssetStatus.Verified;
  if ("pendingEvaluation" in s) return AssetStatus.PendingEvaluation;
  if ("evaluated" in s) return AssetStatus.Evaluated;
  if ("funding" in s) return AssetStatus.Funding;
  if ("inLegalPool" in s) return AssetStatus.InLegalPool;
  if ("legalProcessing" in s) return AssetStatus.LegalProcessing;
  if ("legallyBound" in s) return AssetStatus.LegallyBound;
  if ("notaryPostCheck" in s) return AssetStatus.NotaryPostCheck;
  if ("fractionalized" in s) return AssetStatus.Fractionalized;
  if ("dissolved" in s) return AssetStatus.Dissolved;
  if ("cancelled" in s) return AssetStatus.Cancelled;
  if ("lockedInContract" in s) return AssetStatus.LockedInContract;
  return AssetStatus.PendingVerification;
}

function descriptionFromOnChain(descBytes: number[], descLen: number): string {
  return Buffer.from(descBytes.slice(0, descLen)).toString("utf-8");
}

function optionalPubkey(val: any): string | null {
  if (!val) return null;
  const s = val.toBase58?.();
  return s === "11111111111111111111111111111111" ? null : s ?? null;
}

function onChainAssetToAsset(account: any, assetIdHex: string): Asset {
  return {
    definitionId: assetIdHex,
    assetId: assetIdHex,
    description: descriptionFromOnChain(Array.from(account.description), account.descriptionLen),
    currentOwner: account.currentOwner.toBase58(),
    originalOwner: account.originalOwner.toBase58(),
    status: onChainStatusToAssetStatus(account.status as Record<string, unknown>),
    publicationStatus: PublicationStatus.Published, // on-chain assets are always published
    verificationCount: account.verificationCount,
    verificationThreshold: account.verificationThreshold,
    createdAt: new Date(account.createdAt.toNumber() * 1000),
    updatedAt: new Date(account.updatedAt.toNumber() * 1000),
    // V2 fields (present after realloc at Verified status)
    evaluationCount: account.evaluationCount ?? undefined,
    evaluationThreshold: account.evaluationThreshold ?? undefined,
    minimumPrice: account.minimumPrice?.toNumber?.() ?? undefined,
    vault: optionalPubkey(account.vault),
    fractionMint: optionalPubkey(account.fractionMint),
    totalSupply: account.totalSupply?.toNumber?.() ?? undefined,
    minFractionHolders: account.minFractionHolders ?? undefined,
    fundingTarget: account.fundingTarget?.toNumber?.() ?? undefined,
    lawyer: optionalPubkey(account.lawyer),
    legalDeadline: account.legalDeadline ? new Date(account.legalDeadline.toNumber() * 1000) : null,
    spvDocumentHash: account.spvDocumentHash ? hexFromU8Array(Array.from(account.spvDocumentHash)) : null,
  };
}

export class SolanaAssetRepository implements IAssetRepository {
  async save(asset: Asset): Promise<void> {
    const program = getAssetRegistryProgram();
    const ownerKeypair = await getCustodialKeypair(asset.currentOwner);
    const assetIdBytes = Buffer.from(asset.assetId.replace(/^0x/, ""), "hex");
    const [assetPDA] = getAssetPDA(assetIdBytes);

    await program.methods
      .createAsset(
        Array.from(assetIdBytes) as any,
        asset.description,
        asset.verificationThreshold,
      )
      .accountsPartial({
        asset: assetPDA,
        owner: ownerKeypair.publicKey,
        systemProgram: new PublicKey("11111111111111111111111111111111"),
      })
      .signers([ownerKeypair])
      .rpc();
  }

  async findById(assetId: string): Promise<Asset | null> {
    try {
      const program = getAssetRegistryProgram();
      const assetIdBytes = Buffer.from(assetId.replace(/^0x/, ""), "hex");
      const [assetPDA] = getAssetPDA(assetIdBytes);
      const account = await program.account.asset.fetch(assetPDA);
      return onChainAssetToAsset(account, assetId);
    } catch {
      return null;
    }
  }

  async findByDefinitionId(definitionId: string): Promise<Asset | null> {
    return this.findById(definitionId);
  }

  async findAll(filter?: AssetListFilter, pagination?: PaginationParams): Promise<{ assets: Asset[]; total: number }> {
    const program = getAssetRegistryProgram();
    const allAccounts = await program.account.asset.all();

    let assets = allAccounts.map((acc) => {
      const idHex = hexFromU8Array(Array.from(acc.account.assetId));
      return onChainAssetToAsset(acc.account, idHex);
    });

    if (filter?.ownerWallet) {
      assets = assets.filter((a) => a.currentOwner === filter.ownerWallet);
    }
    if (filter?.publicationStatus) {
      assets = assets.filter((a) => a.publicationStatus === filter.publicationStatus);
    }
    if (filter?.status) {
      assets = assets.filter((a) => a.status === filter.status);
    }
    if (filter?.search) {
      const search = filter.search.toLowerCase();
      assets = assets.filter(
        (a) =>
          a.description.toLowerCase().includes(search) ||
          a.assetId.toLowerCase().includes(search),
      );
    }

    const sorted = sortByDate(assets, "createdAt", pagination?.sortOrder ?? "desc");
    if (!pagination) {
      return { assets: sorted, total: sorted.length };
    }
    const total = sorted.length;
    const items = sorted.slice(pagination.offset, pagination.offset + pagination.limit);
    return { assets: items, total };
  }

  async findByOwner(wallet: string): Promise<Asset[]> {
    const { assets } = await this.findAll({ ownerWallet: wallet });
    return assets;
  }

  async findByStatus(status: AssetStatus): Promise<Asset[]> {
    const { assets } = await this.findAll({ status });
    return assets;
  }

  async updateStatus(assetId: string, status: AssetStatus): Promise<void> {
    // On-chain status changes through other instructions (verify, lock, etc.)
    // This is a no-op for the Solana repo — status is derived from chain state
  }

  async incrementVerificationCount(assetId: string): Promise<number> {
    // On-chain counter increments via verify_asset instruction
    const asset = await this.findById(assetId);
    return asset?.verificationCount ?? 0;
  }

  async addVerification(verification: AssetVerification): Promise<void> {
    const validationProgram = getValidationProgram();
    const identityProgram = getIdentityProgram();
    const verifierKeypair = await getCustodialKeypair(verification.verifierWallet);

    const assetIdBytes = Buffer.from(verification.assetId.replace(/^0x/, ""), "hex");
    const pubkeyBytes = Buffer.from(verification.publicKeyUsed.replace(/^0x/, ""), "hex");
    const sigBytes = Buffer.from(verification.signature.replace(/^0x/, ""), "hex");
    const nameHashBytes = Buffer.from(verification.verifierNameHash.replace(/^0x/, ""), "hex");

    const [assetPDA] = getAssetPDA(assetIdBytes);
    const [verificationPDA] = getAssetVerificationPDA(assetIdBytes, verification.index);

    await validationProgram.methods
      .verifyAsset(
        Array.from(assetIdBytes) as any,
        Array.from(pubkeyBytes) as any,
        Array.from(sigBytes) as any,
        Array.from(nameHashBytes) as any,
      )
      .accountsPartial({
        assetVerification: verificationPDA,
        asset: assetPDA,
        verifier: verifierKeypair.publicKey,
        identityProgram: new PublicKey(config.programs.identity),
        systemProgram: new PublicKey("11111111111111111111111111111111"),
      })
      .signers([verifierKeypair])
      .rpc();
  }

  async getVerifications(assetId: string): Promise<AssetVerification[]> {
    const asset = await this.findById(assetId);
    if (!asset) return [];

    const validationProgram = getValidationProgram();
    const assetIdBytes = Buffer.from(assetId.replace(/^0x/, ""), "hex");
    const verifications: AssetVerification[] = [];

    for (let i = 0; i < asset.verificationCount; i++) {
      try {
        const [verPDA] = getAssetVerificationPDA(assetIdBytes, i);
        const account = await validationProgram.account.assetVerification.fetch(verPDA);
        verifications.push({
          assetId,
          verifierWallet: account.verifier.toBase58(),
          verifierNameHash: hexFromU8Array(Array.from(account.verifierNameHash)),
          publicKeyUsed: hexFromU8Array(Array.from(account.publicKeyUsed)),
          signature: hexFromU8Array(Array.from(account.signature)),
          index: account.index,
          createdAt: new Date(account.verifiedAt.toNumber() * 1000),
        });
      } catch {
        break;
      }
    }

    return verifications;
  }
}

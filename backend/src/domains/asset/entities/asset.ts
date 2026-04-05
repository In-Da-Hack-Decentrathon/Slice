import type { AssetStatus, PublicationStatus } from "../../../shared/types";

/** Document/file metadata stored on Irys (Arweave L1). On-chain: AssetAttribute PDA with AttributeType::Document. */
export interface AssetDocument {
  /** Key name following convention: doc_deed_0, photo_front_0, etc. */
  key: string;
  /** Irys transaction ID (43-char base64url). Download: https://gateway.irys.xyz/{irysTx} */
  irysTx: string;
  /** Original filename */
  name: string;
  /** MIME type */
  mime: string;
  /** File size in bytes */
  size: number;
}

export interface Asset {
  /** Stable server-issued id (UUID); equals `assetId` when the client omits `assetId` on create. */
  definitionId: string;
  assetId: string;
  description: string;
  currentOwner: string;
  originalOwner: string;
  status: AssetStatus;
  publicationStatus: PublicationStatus;
  verificationCount: number;
  verificationThreshold: number;
  createdAt: Date;
  updatedAt: Date;
  /** Photo URLs (mock S3 / picsum for dev) */
  photos?: string[];
  /** Structured metadata (key-value pairs like area, rooms, location, etc.) */
  characteristics?: Record<string, string>;
  /** Irys/Arweave document metadata (deeds, photos, certificates, etc.) */
  documents?: AssetDocument[];
  /** V2 fields — populated after asset reaches Verified status on-chain */
  evaluationCount?: number;
  evaluationThreshold?: number;
  minimumPrice?: number;
  vault?: string | null;
  fractionMint?: string | null;
  totalSupply?: number;
  minFractionHolders?: number;
  fundingTarget?: number;
  lawyer?: string | null;
  legalDeadline?: Date | null;
  spvDocumentHash?: string | null;
}

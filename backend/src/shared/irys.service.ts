/**
 * IrysService — uploads files to Irys (Arweave L1) devnet.
 * Files < 100 KiB are free on devnet.
 * Gateway URL: https://gateway.irys.xyz/{txId}
 */
import { Uploader } from "@irys/upload";
import { Solana } from "@irys/upload-solana";
import { readFileSync } from "fs";
import { gzipSync } from "zlib";

const GATEWAY_BASE = "https://gateway.irys.xyz";
const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50 MB
const COMPRESS_THRESHOLD = 1_000_000; // 1 MB

const ALLOWED_MIMES = new Set([
  "application/pdf",
  "image/jpeg", "image/png", "image/webp", "image/gif", "image/bmp", "image/tiff", "image/svg+xml",
  "text/plain", "text/csv",
  "application/json", "application/xml",
  "application/zip", "application/gzip",
]);

/** MIME types that are already compressed — don't re-compress. */
const INCOMPRESSIBLE = new Set([
  "image/jpeg", "image/png", "image/webp", "image/gif",
  "application/zip", "application/gzip",
  "video/mp4", "video/webm",
]);

export interface IrysUploadResult {
  irysTx: string;
  name: string;
  mime: string;
  size: number;
  originalSize: number;
  compressed: boolean;
  gatewayUrl: string;
}

export class IrysService {
  private uploaderPromise: Promise<any> | null = null;

  constructor(private walletKeyPath: string) {}

  private async getUploader() {
    if (!this.uploaderPromise) {
      this.uploaderPromise = (async () => {
        const resolvedPath = this.walletKeyPath.replace("~", process.env.HOME ?? "");
        const secretKey = JSON.parse(readFileSync(resolvedPath, "utf-8"));
        const irys = await Uploader(Solana).withWallet(secretKey);
        irys.api.config.url = new URL("https://devnet.irys.xyz");
        return irys;
      })();
    }
    return this.uploaderPromise;
  }

  /** Validate file before upload. Throws on invalid. */
  validateFile(file: { size: number; type: string; name: string }): void {
    if (file.size > MAX_FILE_SIZE) {
      throw new Error(`File too large: ${file.size} bytes (max ${MAX_FILE_SIZE})`);
    }
    if (!ALLOWED_MIMES.has(file.type)) {
      throw new Error(`Unsupported file type: ${file.type}. Allowed: ${[...ALLOWED_MIMES].join(", ")}`);
    }
  }

  /** Compress buffer if beneficial. Returns { buffer, compressed, mime, name }. */
  compressIfNeeded(buffer: Buffer, name: string, mime: string): {
    buffer: Buffer; name: string; mime: string; compressed: boolean;
  } {
    if (buffer.length <= COMPRESS_THRESHOLD || INCOMPRESSIBLE.has(mime)) {
      return { buffer, name, mime, compressed: false };
    }

    const gzipped = gzipSync(buffer, { level: 9 });

    // Only use compressed version if it's actually smaller
    if (gzipped.length < buffer.length * 0.9) {
      return {
        buffer: gzipped,
        name: name + ".gz",
        mime: "application/gzip",
        compressed: true,
      };
    }

    return { buffer, name, mime, compressed: false };
  }

  /** Upload buffer to Irys devnet. Returns transaction metadata. */
  async upload(
    rawBuffer: Buffer,
    fileName: string,
    mimeType: string,
    assetId?: string,
  ): Promise<IrysUploadResult> {
    const originalSize = rawBuffer.length;
    const { buffer, name, mime, compressed } = this.compressIfNeeded(rawBuffer, fileName, mimeType);

    const irys = await this.getUploader();

    const tags = [
      { name: "Content-Type", value: mime },
      { name: "App-Name", value: "Slide-RWA" },
      { name: "App-Version", value: "0.1.0" },
      { name: "File-Name", value: name },
    ];
    if (assetId) tags.push({ name: "Asset-Id", value: assetId });
    if (compressed) tags.push({ name: "Original-Content-Type", value: mimeType });

    const receipt = await irys.upload(buffer, { tags });

    return {
      irysTx: receipt.id,
      name,
      mime,
      size: buffer.length,
      originalSize,
      compressed,
      gatewayUrl: `${GATEWAY_BASE}/${receipt.id}`,
    };
  }

  /** Get gateway URL for a transaction ID. */
  gatewayUrl(txId: string): string {
    return `${GATEWAY_BASE}/${txId}`;
  }
}

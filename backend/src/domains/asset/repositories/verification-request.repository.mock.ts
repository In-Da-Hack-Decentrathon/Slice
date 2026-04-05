import type { IVerificationRequestRepository } from "./verification-request.repository";
import type { VerificationRequest } from "../entities/verification-request";
import type { ReviewStatus } from "../../../shared/types";

export class InMemoryVerificationRequestRepository implements IVerificationRequestRepository {
  private requests = new Map<string, VerificationRequest>();

  async save(request: VerificationRequest): Promise<void> {
    this.requests.set(request.id, { ...request });
  }

  async findById(id: string): Promise<VerificationRequest | null> {
    return this.requests.get(id) ?? null;
  }

  async findByAssetId(assetId: string): Promise<VerificationRequest[]> {
    return [...this.requests.values()].filter((r) => r.assetId === assetId);
  }

  async findByVerifier(verifierWallet: string, status?: ReviewStatus): Promise<VerificationRequest[]> {
    return [...this.requests.values()].filter(
      (r) => r.verifierWallet === verifierWallet && (!status || r.status === status),
    );
  }

  async updateStatus(id: string, status: ReviewStatus, notes?: string | null): Promise<void> {
    const request = this.requests.get(id);
    if (request) {
      request.status = status;
      if (notes !== undefined) request.notes = notes;
      request.updatedAt = new Date();
    }
  }
}

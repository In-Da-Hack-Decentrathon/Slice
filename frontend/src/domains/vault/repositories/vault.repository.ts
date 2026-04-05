import { api } from "@/lib/api/client";
import type { Vault, VaultStatus } from "../entities/vault";
import type { PaginatedResponse, PaginationParams } from "@/shared/types";

export interface VaultRepository {
  /** List vaults (paginated) */
  list(params?: PaginationParams & { status?: VaultStatus }): Promise<PaginatedResponse<Vault>>;

  /** Initialize vault for an evaluated asset (Oracle) */
  initialize(input: { assetId: string; totalSupply: number }): Promise<Vault>;

  /** Get vault details */
  getByAsset(assetId: string): Promise<Vault>;

  /** Dissolve vault — burn all tokens (Oracle) */
  dissolve(assetId: string): Promise<{ ok: true }>;
}

export const vaultRepository: VaultRepository = {
  async list(params) {
    return api.getPaginated("/api/v1/vaults", params);
  },
  async initialize(input) {
    return api.post("/api/v1/vaults", input);
  },
  async getByAsset(assetId) {
    return api.get(`/api/v1/vaults/${encodeURIComponent(assetId)}`);
  },
  async dissolve(assetId) {
    return api.delete(`/api/v1/vaults/${encodeURIComponent(assetId)}`);
  },
};

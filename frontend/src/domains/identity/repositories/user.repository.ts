import { api } from "@/lib/api/client";
import type { Role, User, UserReputation } from "../entities/user";
import type { PaginatedResponse, PaginationParams } from "@/shared/types";

export interface UserRepository {
  search(params?: PaginationParams & { q?: string; role?: Role }): Promise<PaginatedResponse<User>>;
  register(wallet: string, nameHash: string): Promise<User>;
  getByWallet(wallet: string): Promise<User>;
  grantVerifier(wallet: string): Promise<User>;
  setRole(wallet: string, role: Role): Promise<User>;
  getReputation(wallet: string): Promise<UserReputation>;
  listVerifiers(): Promise<User[]>;
  listByRole(role: Role, params?: PaginationParams): Promise<PaginatedResponse<User>>;
}

export const userRepository: UserRepository = {
  async search(params) {
    return api.getPaginated("/api/v1/users/search", params);
  },
  async register(wallet, nameHash) {
    return api.post("/api/v1/users/register", { wallet, nameHash });
  },
  async getByWallet(wallet) {
    return api.get(`/api/v1/users/${encodeURIComponent(wallet)}`);
  },
  async grantVerifier(wallet) {
    return api.post("/api/v1/users/grant-verifier", { wallet });
  },
  async setRole(wallet, role) {
    return api.post(`/api/v1/users/${encodeURIComponent(wallet)}/role`, { role });
  },
  async getReputation(wallet) {
    return api.get(`/api/v1/users/${encodeURIComponent(wallet)}/reputation`);
  },
  async listVerifiers() {
    return api.get("/api/v1/users/verifiers");
  },
  async listByRole(role, params) {
    return api.getPaginated(`/api/v1/users/by-role/${encodeURIComponent(role)}`, params);
  },
};

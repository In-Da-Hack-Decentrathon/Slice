import type { User } from "../entities/user";
import type { Role } from "../../../shared/types";

export interface UserSearchParams {
  q?: string; // search name (substring) or wallet (prefix)
  role?: Role;
  limit: number;
  offset: number;
  sortOrder: "asc" | "desc";
}

export interface CacheOpts {
  withoutCache?: boolean;
}

export interface IUserRepository {
  findByWallet(wallet: string, opts?: CacheOpts): Promise<User | null>;
  save(user: User): Promise<void>;
  updateRole(wallet: string, role: Role): Promise<void>;
  findByRole(role: Role): Promise<User[]>;
  search(params: UserSearchParams): Promise<{ users: User[]; total: number }>;
  findAll(params: { role?: Role; limit: number; offset: number; sortOrder: "asc" | "desc" }): Promise<{ users: User[]; total: number }>;
}

import type { Role } from "../../../shared/types";

export interface User {
  wallet: string;
  nameHash: string; // keccak256(full_name) — real name stored only in backend DB
  name?: string; // real name — backend-only, never goes on-chain
  role: Role;
  createdAt: Date;
}

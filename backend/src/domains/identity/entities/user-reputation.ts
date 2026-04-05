import type { Role } from "../../../shared/types";

export interface UserReputation {
  wallet: string;
  role: Role;
  ratingScore: number;
  successfulDeals: number;
  failedDeals: number;
  totalVotesCast: number;
  stakeLamports: number;
  createdAt: Date;
  updatedAt: Date;
}

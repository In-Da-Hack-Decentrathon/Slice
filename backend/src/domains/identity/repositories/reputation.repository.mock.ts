import type { IReputationRepository } from "./reputation.repository";
import type { UserReputation } from "../entities/user-reputation";
import { Role } from "../../../shared/types";

export class InMemoryReputationRepository implements IReputationRepository {
  private store = new Map<string, UserReputation>();

  async findByWallet(wallet: string): Promise<UserReputation | null> {
    return this.store.get(wallet) ?? null;
  }

  async updateReputation(wallet: string, deltaScore: number, success: boolean): Promise<void> {
    const existing = this.store.get(wallet);
    if (existing) {
      existing.ratingScore += deltaScore;
      if (success) existing.successfulDeals++;
      else existing.failedDeals++;
      existing.updatedAt = new Date();
    } else {
      this.store.set(wallet, {
        wallet,
        role: Role.Regular,
        ratingScore: deltaScore,
        successfulDeals: success ? 1 : 0,
        failedDeals: success ? 0 : 1,
        totalVotesCast: 0,
        stakeLamports: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    }
  }
}

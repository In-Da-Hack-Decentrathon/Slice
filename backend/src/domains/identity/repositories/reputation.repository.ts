import type { UserReputation } from "../entities/user-reputation";

export interface IReputationRepository {
  findByWallet(wallet: string): Promise<UserReputation | null>;
  updateReputation(wallet: string, deltaScore: number, success: boolean): Promise<void>;
}

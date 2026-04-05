import { PublicKey } from "@solana/web3.js";
import type { IReputationRepository } from "./reputation.repository";
import type { UserReputation } from "../entities/user-reputation";
import { onChainRoleToRole } from "../../../shared/anchor-mappers";
import { getUserReputationPDA, getIdentityConfigPDA } from "../../../shared/pda";
import { getIdentityProgram } from "../../../config/programs";
import { getOracleKeypair } from "../../../config/oracle";

export class SolanaReputationRepository implements IReputationRepository {
  async findByWallet(wallet: string): Promise<UserReputation | null> {
    try {
      const program = getIdentityProgram();
      const walletPubkey = new PublicKey(wallet);
      const [reputationPDA] = getUserReputationPDA(walletPubkey);
      const account = await program.account.userReputation.fetch(reputationPDA);

      return {
        wallet: account.wallet.toBase58(),
        role: onChainRoleToRole(account.role as Record<string, unknown>),
        ratingScore: account.ratingScore,
        successfulDeals: account.successfulDeals,
        failedDeals: account.failedDeals,
        totalVotesCast: account.totalVotesCast,
        stakeLamports: account.stakeLamports?.toNumber?.() ?? 0,
        createdAt: new Date(account.createdAt.toNumber() * 1000),
        updatedAt: new Date(account.updatedAt.toNumber() * 1000),
      };
    } catch {
      return null;
    }
  }

  async updateReputation(wallet: string, deltaScore: number, success: boolean): Promise<void> {
    const program = getIdentityProgram();
    const oracle = getOracleKeypair();
    const walletPubkey = new PublicKey(wallet);
    const [reputationPDA] = getUserReputationPDA(walletPubkey);
    const [configPDA] = getIdentityConfigPDA();

    await program.methods
      .updateReputation(deltaScore, success)
      .accountsPartial({
        reputation: reputationPDA,
        wallet: walletPubkey,
        config: configPDA,
        oracle: oracle.publicKey,
      })
      .signers([oracle])
      .rpc();
  }
}

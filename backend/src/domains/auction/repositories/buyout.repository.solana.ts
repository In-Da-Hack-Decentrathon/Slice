import { PublicKey } from "@solana/web3.js";
import type { IBuyoutRepository } from "./buyout.repository";

const TOKEN_2022_PROGRAM_ID = new PublicKey("TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb");
const ASSOCIATED_TOKEN_PROGRAM_ID = new PublicKey("ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL");

function getAssociatedTokenAddress(mint: PublicKey, owner: PublicKey): PublicKey {
  const [ata] = PublicKey.findProgramAddressSync(
    [owner.toBuffer(), TOKEN_2022_PROGRAM_ID.toBuffer(), mint.toBuffer()],
    ASSOCIATED_TOKEN_PROGRAM_ID,
  );
  return ata;
}
import type { BuyoutAuction } from "../entities/buyout-auction";
import type { BuyoutVote } from "../entities/buyout-vote";
import { BuyoutStatus } from "../../../shared/types";
import { type PaginationParams, sortByDate, paginate } from "../../../shared/pagination";
import { getBuyoutAuctionPDA, getBuyoutVotePDA, getFractionMintPDA, getVaultPDA, SYSTEM_PROGRAM_ID } from "../../../shared/pda";
import { getAuctionProgram } from "../../../config/programs";
import { getOracleKeypair } from "../../../config/oracle";
import { getCustodialKeypair } from "../../../shared/custodial-signer";
import { config } from "../../../config";
import BN from "bn.js";

function onChainStatusToBuyoutStatus(s: Record<string, unknown>): BuyoutStatus {
  if ("accepted" in s) return BuyoutStatus.Accepted;
  if ("rejected" in s) return BuyoutStatus.Rejected;
  if ("executed" in s) return BuyoutStatus.Executed;
  if ("expired" in s) return BuyoutStatus.Expired;
  return BuyoutStatus.Proposed;
}

export class SolanaBuyoutRepository implements IBuyoutRepository {
  async findAll(
    filter?: { status?: BuyoutStatus; assetId?: string },
    pagination?: PaginationParams,
  ): Promise<{ buyouts: BuyoutAuction[]; total: number }> {
    const program = getAuctionProgram();
    const allAccounts = await program.account.buyoutAuction.all();
    let buyouts: BuyoutAuction[] = allAccounts.map((acc) => {
      const assetId = "0x" + Buffer.from(acc.account.assetId as number[]).toString("hex");
      const buyoutId = "0x" + Buffer.from(acc.account.buyoutId as number[]).toString("hex");
      return {
        assetId,
        buyoutId,
        proposer: (acc.account as any).proposer.toBase58(),
        offerPerToken: (acc.account as any).offerPerToken.toNumber(),
        voteDeadline: new Date((acc.account as any).voteDeadline.toNumber() * 1000),
        quorumBps: (acc.account as any).quorumBps,
        acceptWeighted: (acc.account as any).acceptWeighted.toNumber(),
        rejectWeighted: (acc.account as any).rejectWeighted.toNumber(),
        status: onChainStatusToBuyoutStatus(acc.account.status as Record<string, unknown>),
      };
    });
    if (filter?.status) {
      buyouts = buyouts.filter((b) => b.status === filter.status);
    }
    if (filter?.assetId) {
      buyouts = buyouts.filter((b) => b.assetId === filter.assetId);
    }
    const sorted = sortByDate(buyouts, "voteDeadline", pagination?.sortOrder ?? "desc");
    if (!pagination) return { buyouts: sorted, total: sorted.length };
    const result = paginate(sorted, pagination);
    return { buyouts: result.items, total: result.total };
  }

  async getBuyout(assetId: string, buyoutId: string): Promise<BuyoutAuction | null> {
    try {
      const program = getAuctionProgram();
      const assetIdBuf = Buffer.from(assetId.replace(/^0x/, ""), "hex");
      const buyoutIdBuf = Buffer.from(buyoutId.replace(/^0x/, ""), "hex");
      const [pda] = getBuyoutAuctionPDA(assetIdBuf, buyoutIdBuf);
      const account = await program.account.buyoutAuction.fetch(pda);

      return {
        assetId,
        buyoutId,
        proposer: (account as any).proposer.toBase58(),
        offerPerToken: (account as any).offerPerToken.toNumber(),
        voteDeadline: new Date((account as any).voteDeadline.toNumber() * 1000),
        quorumBps: (account as any).quorumBps,
        acceptWeighted: (account as any).acceptWeighted.toNumber(),
        rejectWeighted: (account as any).rejectWeighted.toNumber(),
        status: onChainStatusToBuyoutStatus(account.status as Record<string, unknown>),
      };
    } catch {
      return null;
    }
  }

  async getVote(assetId: string, buyoutId: string, voter: string): Promise<BuyoutVote | null> {
    try {
      const program = getAuctionProgram();
      const assetIdBuf = Buffer.from(assetId.replace(/^0x/, ""), "hex");
      const buyoutIdBuf = Buffer.from(buyoutId.replace(/^0x/, ""), "hex");
      const voterPk = new PublicKey(voter);
      const [pda] = getBuyoutVotePDA(assetIdBuf, buyoutIdBuf, voterPk);
      const account = await program.account.buyoutVote.fetch(pda);

      return {
        assetId,
        buyoutId,
        voter,
        approve: (account as any).approve,
        weight: (account as any).weight.toNumber(),
      };
    } catch {
      return null;
    }
  }

  async proposeBuyout(
    assetId: string,
    buyoutId: string,
    offerPerToken: number,
    voteDeadline: Date,
    quorumBps: number,
    paymentMint: string,
  ): Promise<BuyoutAuction> {
    const program = getAuctionProgram();
    const oracle = getOracleKeypair();
    const assetIdBuf = Buffer.from(assetId.replace(/^0x/, ""), "hex");
    const buyoutIdBuf = Buffer.from(buyoutId.replace(/^0x/, ""), "hex");
    const [buyoutPDA] = getBuyoutAuctionPDA(assetIdBuf, buyoutIdBuf);
    const deadlineTs = Math.floor(voteDeadline.getTime() / 1000);

    const [vaultPDA] = getVaultPDA(assetIdBuf);

    await (program.methods as any)
      .proposeBuyout(
        Array.from(assetIdBuf),
        Array.from(buyoutIdBuf),
        new BN(offerPerToken),
        new BN(deadlineTs),
        quorumBps,
        new PublicKey(paymentMint),
      )
      .accountsPartial({
        buyout: buyoutPDA,
        vault: vaultPDA,
        vaultProgram: new PublicKey(config.programs.vault),
        proposer: oracle.publicKey,
        systemProgram: SYSTEM_PROGRAM_ID,
      })
      .signers([oracle])
      .rpc();

    return (await this.getBuyout(assetId, buyoutId))!;
  }

  async voteBuyout(assetId: string, buyoutId: string, voter: string, approve: boolean): Promise<void> {
    const program = getAuctionProgram();
    const voterKeypair = await getCustodialKeypair(voter);
    const assetIdBuf = Buffer.from(assetId.replace(/^0x/, ""), "hex");
    const buyoutIdBuf = Buffer.from(buyoutId.replace(/^0x/, ""), "hex");
    const [buyoutPDA] = getBuyoutAuctionPDA(assetIdBuf, buyoutIdBuf);
    const [votePDA] = getBuyoutVotePDA(assetIdBuf, buyoutIdBuf, voterKeypair.publicKey);

    // Voter's fraction token account (ATA for fraction mint)
    const [fractionMint] = getFractionMintPDA(assetIdBuf);
    const voterTokenAccount = getAssociatedTokenAddress(fractionMint, voterKeypair.publicKey);

    await program.methods
      .voteBuyout(
        Array.from(assetIdBuf) as any,
        Array.from(buyoutIdBuf) as any,
        approve,
      )
      .accountsPartial({
        buyout: buyoutPDA,
        vote: votePDA,
        voter: voterKeypair.publicKey,
        voterTokenAccount,
        systemProgram: SYSTEM_PROGRAM_ID,
      })
      .signers([voterKeypair])
      .rpc();
  }

  async finalizeBuyout(assetId: string, buyoutId: string): Promise<void> {
    const program = getAuctionProgram();
    const oracle = getOracleKeypair();
    const assetIdBuf = Buffer.from(assetId.replace(/^0x/, ""), "hex");
    const buyoutIdBuf = Buffer.from(buyoutId.replace(/^0x/, ""), "hex");
    const [buyoutPDA] = getBuyoutAuctionPDA(assetIdBuf, buyoutIdBuf);

    await (program.methods as any)
      .finalizeBuyout(
        Array.from(assetIdBuf),
        Array.from(buyoutIdBuf),
      )
      .accountsPartial({
        buyout: buyoutPDA,
        caller: oracle.publicKey,
      })
      .signers([oracle])
      .rpc();
  }

  async listVotes(assetId: string, buyoutId: string): Promise<BuyoutVote[]> {
    const program = getAuctionProgram();
    const allAccounts = await program.account.buyoutVote.all();
    return allAccounts
      .filter((acc) => {
        const bId = "0x" + Buffer.from((acc.account as any).buyoutId as number[]).toString("hex");
        return bId === buyoutId;
      })
      .map((acc) => ({
        assetId,
        buyoutId,
        voter: (acc.account as any).voter.toBase58(),
        approve: (acc.account as any).approve,
        weight: ((acc.account as any).voteWeight ?? (acc.account as any).weight)?.toNumber?.() ?? 1,
      }));
  }
}

import { PublicKey } from "@solana/web3.js";
import type { INotaryRepository } from "./notary.repository";
import type { NotaryRound } from "../entities/notary-round";
import type { NotaryVote } from "../entities/notary-vote";
import type { FeeConfig } from "../entities/fee-config";
import { NotaryRoundType } from "../../../shared/types";
import { type PaginationParams, sortByDate, paginate } from "../../../shared/pagination";
import {
  getFeeConfigPDA,
  getNotaryRoundPDA,
  getNotaryVotePDA,
  getUserPDA,
  getUserReputationPDA,
  getAssetPDA,
  SYSTEM_PROGRAM_ID,
} from "../../../shared/pda";
import { getComplianceOnChainProgram } from "../../../config/programs";
import { getOracleKeypair } from "../../../config/oracle";
import { config } from "../../../config";

function roundTypeToAnchorEnum(roundType: NotaryRoundType): Record<string, Record<string, never>> {
  return roundType === NotaryRoundType.PreCheck
    ? { preCheck: {} }
    : { postCheck: {} };
}

function onChainRoundStatusToString(s: Record<string, unknown>): string {
  if ("active" in s) return "active";
  if ("finalized" in s) return "finalized";
  if ("failed" in s) return "failed";
  return "active";
}

export class SolanaNotaryRepository implements INotaryRepository {
  async findAllRounds(
    filter?: { status?: string },
    pagination?: PaginationParams,
  ): Promise<{ rounds: NotaryRound[]; total: number }> {
    const program = getComplianceOnChainProgram();
    const allAccounts = await program.account.notaryRound.all();
    let rounds: NotaryRound[] = allAccounts.map((acc) => {
      const assetId = "0x" + Buffer.from(acc.account.assetId as number[]).toString("hex");
      const roundTypeRaw = acc.account.roundType as Record<string, unknown>;
      const roundType = "preCheck" in roundTypeRaw ? NotaryRoundType.PreCheck : NotaryRoundType.PostCheck;
      return {
        assetId,
        roundType,
        status: onChainRoundStatusToString(acc.account.status as Record<string, unknown>),
        requiredVotes: acc.account.requiredVotes,
        quorumBps: acc.account.quorumBps,
        deadline: new Date((acc.account.deadline as any).toNumber() * 1000),
        totalWeight: (acc.account as any).totalWeight?.toNumber?.() ?? (acc.account as any).totalWeight,
        acceptWeight: (acc.account as any).acceptWeight?.toNumber?.() ?? (acc.account as any).acceptWeight,
      };
    });
    if (filter?.status) {
      rounds = rounds.filter((r) => r.status === filter.status);
    }
    const sorted = sortByDate(rounds, "deadline", pagination?.sortOrder ?? "desc");
    if (!pagination) return { rounds: sorted, total: sorted.length };
    const result = paginate(sorted, pagination);
    return { rounds: result.items, total: result.total };
  }

  async getFeeConfig(): Promise<FeeConfig | null> {
    try {
      const program = getComplianceOnChainProgram();
      const [feeConfigPDA] = getFeeConfigPDA();
      const account = await program.account.feeConfig.fetch(feeConfigPDA);
      return {
        minAppraiserFee: (account as any).minAppraiserFee?.toNumber?.() ?? (account as any).minAppraiserFee,
        minLawyerFee: (account as any).minLawyerFee?.toNumber?.() ?? (account as any).minLawyerFee,
        minNotaryFeePool: (account as any).minNotaryFeePool?.toNumber?.() ?? (account as any).minNotaryFeePool,
        appraiserPct: (account as any).appraiserPct,
        lawyerPct: (account as any).lawyerPct,
        platformPct: (account as any).platformPct,
        platformTreasury: (account as any).platformTreasury.toBase58(),
      };
    } catch {
      return null;
    }
  }

  async startRound(
    assetId: string,
    roundType: NotaryRoundType,
    requiredVotes: number,
    quorumBps: number,
    deadline: Date,
  ): Promise<void> {
    const program = getComplianceOnChainProgram();
    const oracle = getOracleKeypair();
    const assetIdBytes = Buffer.from(assetId.replace(/^0x/, ""), "hex");
    const [notaryRoundPDA] = getNotaryRoundPDA(assetIdBytes, roundType);
    const [assetPDA] = getAssetPDA(assetIdBytes);
    const [feeConfigPDA] = getFeeConfigPDA();

    await program.methods
      .startNotaryRound(
        Array.from(assetIdBytes) as any,
        roundTypeToAnchorEnum(roundType) as any,
        requiredVotes,
        quorumBps,
        Math.floor(deadline.getTime() / 1000),
      )
      .accountsPartial({
        notaryRound: notaryRoundPDA,
        asset: assetPDA,
        feeConfig: feeConfigPDA,
        authority: oracle.publicKey,
        systemProgram: SYSTEM_PROGRAM_ID,
      })
      .signers([oracle])
      .rpc();
  }

  async castVote(
    assetId: string,
    roundType: NotaryRoundType,
    notary: string,
    isValid: boolean,
    documentHash: string,
  ): Promise<void> {
    const program = getComplianceOnChainProgram();
    const oracle = getOracleKeypair();
    const assetIdBytes = Buffer.from(assetId.replace(/^0x/, ""), "hex");
    const notaryPubkey = new PublicKey(notary);
    const docHashBytes = Buffer.from(documentHash.replace(/^0x/, ""), "hex");

    const [notaryRoundPDA] = getNotaryRoundPDA(assetIdBytes, roundType);
    const [notaryVotePDA] = getNotaryVotePDA(assetIdBytes, roundType, notaryPubkey);
    const [userPDA] = getUserPDA(notaryPubkey);
    const [reputationPDA] = getUserReputationPDA(notaryPubkey);

    await program.methods
      .castNotaryVote(
        Array.from(assetIdBytes) as any,
        roundTypeToAnchorEnum(roundType) as any,
        isValid,
        Array.from(docHashBytes) as any,
      )
      .accountsPartial({
        notaryVote: notaryVotePDA,
        notaryRound: notaryRoundPDA,
        user: userPDA,
        reputation: reputationPDA,
        notary: notaryPubkey,
        authority: oracle.publicKey,
        identityProgram: new PublicKey(config.programs.identity),
        systemProgram: SYSTEM_PROGRAM_ID,
      })
      .signers([oracle])
      .rpc();
  }

  async finalizeRound(assetId: string, roundType: NotaryRoundType): Promise<void> {
    const program = getComplianceOnChainProgram();
    const oracle = getOracleKeypair();
    const assetIdBytes = Buffer.from(assetId.replace(/^0x/, ""), "hex");
    const [notaryRoundPDA] = getNotaryRoundPDA(assetIdBytes, roundType);
    const [assetPDA] = getAssetPDA(assetIdBytes);

    await program.methods
      .finalizeNotaryRound(
        Array.from(assetIdBytes) as any,
        roundTypeToAnchorEnum(roundType) as any,
      )
      .accountsPartial({
        notaryRound: notaryRoundPDA,
        asset: assetPDA,
        authority: oracle.publicKey,
      })
      .signers([oracle])
      .rpc();
  }

  async getRound(assetId: string, roundType: NotaryRoundType): Promise<NotaryRound | null> {
    try {
      const program = getComplianceOnChainProgram();
      const assetIdBytes = Buffer.from(assetId.replace(/^0x/, ""), "hex");
      const [notaryRoundPDA] = getNotaryRoundPDA(assetIdBytes, roundType);
      const account = await program.account.notaryRound.fetch(notaryRoundPDA);

      return {
        assetId,
        roundType,
        status: onChainRoundStatusToString(account.status as Record<string, unknown>),
        requiredVotes: account.requiredVotes,
        quorumBps: account.quorumBps,
        deadline: new Date((account.deadline as any).toNumber() * 1000),
        totalWeight: (account as any).totalWeight?.toNumber?.() ?? (account as any).totalWeight,
        acceptWeight: (account as any).acceptWeight?.toNumber?.() ?? (account as any).acceptWeight,
      };
    } catch {
      return null;
    }
  }

  async getVote(assetId: string, roundType: NotaryRoundType, notary: string): Promise<NotaryVote | null> {
    try {
      const program = getComplianceOnChainProgram();
      const assetIdBytes = Buffer.from(assetId.replace(/^0x/, ""), "hex");
      const notaryPubkey = new PublicKey(notary);
      const [notaryVotePDA] = getNotaryVotePDA(assetIdBytes, roundType, notaryPubkey);
      const account = await program.account.notaryVote.fetch(notaryVotePDA);

      return {
        assetId,
        roundType,
        notary,
        isValid: account.isValid,
        weight: (account as any).weight?.toNumber?.() ?? (account as any).weight,
        documentHash: "0x" + Buffer.from(account.documentHash as any).toString("hex"),
      };
    } catch {
      return null;
    }
  }
}

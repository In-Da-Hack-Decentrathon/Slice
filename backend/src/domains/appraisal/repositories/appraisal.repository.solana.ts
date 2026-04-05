import { PublicKey } from "@solana/web3.js";
import type { IAppraisalRepository } from "./appraisal.repository";
import type { AppraisalRound } from "../entities/appraisal-round";
import type { AppraisalCommit } from "../entities/appraisal-commit";
import type { AppraisalConfig } from "../entities/appraisal-config";
import { AppraisalRoundStatus } from "../../../shared/types";
import { type PaginationParams, sortByDate, paginate } from "../../../shared/pagination";
import {
  getAppraisalConfigPDA,
  getAppraisalRoundPDA,
  getAppraisalCommitPDA,
  SYSTEM_PROGRAM_ID,
} from "../../../shared/pda";
import { getAppraisalProgram } from "../../../config/programs";
import { getOracleKeypair } from "../../../config/oracle";
import BN from "bn.js";

function onChainStatusToAppraisalRoundStatus(s: Record<string, unknown>): AppraisalRoundStatus {
  if ("revealPhase" in s) return AppraisalRoundStatus.RevealPhase;
  if ("finalized" in s) return AppraisalRoundStatus.Finalized;
  if ("failed" in s) return AppraisalRoundStatus.Failed;
  return AppraisalRoundStatus.CommitPhase;
}

function mapRound(account: any, assetId: string): AppraisalRound {
  return {
    assetId,
    status: onChainStatusToAppraisalRoundStatus(account.status as Record<string, unknown>),
    requiredAppraisals: account.requiredAppraisals,
    commitDeadline: new Date(account.commitDeadline.toNumber() * 1000),
    revealDeadline: new Date(account.revealDeadline.toNumber() * 1000),
    medianPrice: account.medianPrice ? account.medianPrice.toNumber() : undefined,
    minFractionHolders: account.minFractionHolders ?? undefined,
  };
}

function mapCommit(account: any, assetId: string): AppraisalCommit {
  return {
    assetId,
    appraiser: account.appraiser.toBase58(),
    commitmentHash: Buffer.from(account.commitmentHash).toString("hex"),
    stakeLamports: account.stakeLamports.toNumber(),
    revealed: account.revealed,
    revealedPrice: account.revealedPrice ? account.revealedPrice.toNumber() : undefined,
    revealedMinHolders: account.revealedMinHolders ?? undefined,
  };
}

export class SolanaAppraisalRepository implements IAppraisalRepository {
  async findAllRounds(
    filter?: { status?: AppraisalRoundStatus },
    pagination?: PaginationParams,
  ): Promise<{ rounds: AppraisalRound[]; total: number }> {
    const program = getAppraisalProgram();
    const allAccounts = await program.account.appraisalRound.all();
    let rounds = allAccounts.map((acc) => {
      const assetId = "0x" + Buffer.from(acc.account.assetId as number[]).toString("hex");
      return mapRound(acc.account, assetId);
    });
    if (filter?.status) {
      rounds = rounds.filter((r) => r.status === filter.status);
    }
    const sorted = sortByDate(rounds, "commitDeadline", pagination?.sortOrder ?? "desc");
    if (!pagination) return { rounds: sorted, total: sorted.length };
    const result = paginate(sorted, pagination);
    return { rounds: result.items, total: result.total };
  }

  async getConfig(): Promise<AppraisalConfig | null> {
    try {
      const program = getAppraisalProgram();
      const [configPDA] = getAppraisalConfigPDA();
      const account = await program.account.appraisalConfig.fetch(configPDA);
      return {
        authority: account.authority.toBase58(),
        minStakeLamports: account.minStakeLamports.toNumber(),
        outlierThresholdBps: account.outlierThresholdBps,
        slashRateBps: account.slashRateBps,
        revealWindowSeconds: account.revealWindowSeconds,
      };
    } catch {
      return null;
    }
  }

  async getRound(assetId: string): Promise<AppraisalRound | null> {
    try {
      const program = getAppraisalProgram();
      const assetIdBytes = Buffer.from(assetId.replace(/^0x/, ""), "hex");
      const [roundPDA] = getAppraisalRoundPDA(assetIdBytes);
      const account = await program.account.appraisalRound.fetch(roundPDA);
      return mapRound(account, assetId);
    } catch {
      return null;
    }
  }

  async getCommit(assetId: string, appraiser: string): Promise<AppraisalCommit | null> {
    try {
      const program = getAppraisalProgram();
      const assetIdBytes = Buffer.from(assetId.replace(/^0x/, ""), "hex");
      const appraiserPubkey = new PublicKey(appraiser);
      const [commitPDA] = getAppraisalCommitPDA(assetIdBytes, appraiserPubkey);
      const account = await program.account.appraisalCommit.fetch(commitPDA);
      return mapCommit(account, assetId);
    } catch {
      return null;
    }
  }

  async getCommitsForRound(assetId: string): Promise<AppraisalCommit[]> {
    const program = getAppraisalProgram();
    const allAccounts = await program.account.appraisalCommit.all();
    return allAccounts
      .filter((acc) => {
        const id = Buffer.from(acc.account.assetId).toString("hex");
        return id === assetId.replace(/^0x/, "");
      })
      .map((acc) => mapCommit(acc.account, assetId));
  }

  async startRound(assetId: string, requiredAppraisals: number, commitDeadline: Date): Promise<void> {
    const program = getAppraisalProgram();
    const oracle = getOracleKeypair();
    const assetIdBytes = Buffer.from(assetId.replace(/^0x/, ""), "hex");
    const [roundPDA] = getAppraisalRoundPDA(assetIdBytes);
    const [configPDA] = getAppraisalConfigPDA();

    const commitTs = Math.floor(commitDeadline.getTime() / 1000);

    await program.methods
      .startRound(
        Array.from(assetIdBytes) as any,
        requiredAppraisals,
        new BN(commitTs) as any,
      )
      .accountsPartial({
        appraisalRound: roundPDA,
        appraisalConfig: configPDA,
        authority: oracle.publicKey,
        systemProgram: SYSTEM_PROGRAM_ID,
      })
      .signers([oracle])
      .rpc();
  }

  async commitAppraisal(
    assetId: string,
    appraiser: string,
    commitmentHash: string,
    stakeLamports: number,
  ): Promise<void> {
    const program = getAppraisalProgram();
    const oracle = getOracleKeypair();
    const assetIdBytes = Buffer.from(assetId.replace(/^0x/, ""), "hex");
    const appraiserPubkey = new PublicKey(appraiser);
    const [roundPDA] = getAppraisalRoundPDA(assetIdBytes);
    const [commitPDA] = getAppraisalCommitPDA(assetIdBytes, appraiserPubkey);

    await program.methods
      .commitAppraisal(
        Array.from(assetIdBytes) as any,
        Array.from(Buffer.from(commitmentHash.replace(/^0x/, ""), "hex")) as any,
        new BN(stakeLamports) as any,
      )
      .accountsPartial({
        appraisalRound: roundPDA,
        appraisalCommit: commitPDA,
        appraiser: appraiserPubkey,
        authority: oracle.publicKey,
        systemProgram: SYSTEM_PROGRAM_ID,
      })
      .signers([oracle])
      .rpc();
  }

  async revealAppraisal(
    assetId: string,
    appraiser: string,
    price: number,
    minHolders: number,
    salt: string,
  ): Promise<void> {
    const program = getAppraisalProgram();
    const oracle = getOracleKeypair();
    const assetIdBytes = Buffer.from(assetId.replace(/^0x/, ""), "hex");
    const appraiserPubkey = new PublicKey(appraiser);
    const [roundPDA] = getAppraisalRoundPDA(assetIdBytes);
    const [commitPDA] = getAppraisalCommitPDA(assetIdBytes, appraiserPubkey);

    await program.methods
      .revealAppraisal(
        Array.from(assetIdBytes) as any,
        new BN(price) as any,
        minHolders,
        salt,
      )
      .accountsPartial({
        appraisalRound: roundPDA,
        appraisalCommit: commitPDA,
        appraiser: appraiserPubkey,
        authority: oracle.publicKey,
      })
      .signers([oracle])
      .rpc();
  }

  async finalizeAppraisal(
    assetId: string,
    revealedPrices: number[],
    revealedMinHolders: number[],
  ): Promise<void> {
    const program = getAppraisalProgram();
    const oracle = getOracleKeypair();
    const assetIdBytes = Buffer.from(assetId.replace(/^0x/, ""), "hex");
    const [roundPDA] = getAppraisalRoundPDA(assetIdBytes);
    const [configPDA] = getAppraisalConfigPDA();

    await program.methods
      .finalizeAppraisal(
        Array.from(assetIdBytes) as any,
        revealedPrices.map((p) => new BN(p)) as any,
        revealedMinHolders,
      )
      .accountsPartial({
        appraisalRound: roundPDA,
        appraisalConfig: configPDA,
        authority: oracle.publicKey,
      })
      .signers([oracle])
      .rpc();
  }
}

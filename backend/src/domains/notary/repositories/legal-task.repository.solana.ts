import { PublicKey } from "@solana/web3.js";
import type { ILegalTaskRepository } from "./legal-task.repository";
import type { LegalTask } from "../entities/legal-task";
import { LegalTaskStatus } from "../../../shared/types";
import { type PaginationParams, paginate } from "../../../shared/pagination";
import { getLegalTaskPDA, getAssetPDA, SYSTEM_PROGRAM_ID } from "../../../shared/pda";
import { getComplianceOnChainProgram } from "../../../config/programs";
import { getOracleKeypair } from "../../../config/oracle";

function onChainLegalTaskStatus(s: Record<string, unknown>): LegalTaskStatus {
  if ("available" in s) return LegalTaskStatus.Available;
  if ("claimed" in s) return LegalTaskStatus.Claimed;
  if ("completed" in s) return LegalTaskStatus.Completed;
  if ("expired" in s) return LegalTaskStatus.Expired;
  return LegalTaskStatus.Available;
}

function legalTaskStatusToAnchorEnum(status: LegalTaskStatus): Record<string, Record<string, never>> {
  switch (status) {
    case LegalTaskStatus.Available:
      return { available: {} };
    case LegalTaskStatus.Claimed:
      return { claimed: {} };
    case LegalTaskStatus.Completed:
      return { completed: {} };
    case LegalTaskStatus.Expired:
      return { expired: {} };
  }
}

function optionalPubkey(val: any): string | null {
  if (!val) return null;
  const s = val.toBase58?.();
  return s === "11111111111111111111111111111111" ? null : s ?? null;
}

export class SolanaLegalTaskRepository implements ILegalTaskRepository {
  async findAll(
    filter?: { status?: LegalTaskStatus },
    pagination?: PaginationParams,
  ): Promise<{ tasks: LegalTask[]; total: number }> {
    const program = getComplianceOnChainProgram();
    const allAccounts = await program.account.legalTask.all();
    let tasks: LegalTask[] = allAccounts.map((acc) => {
      const assetId = "0x" + Buffer.from(acc.account.assetId as number[]).toString("hex");
      return {
        assetId,
        status: onChainLegalTaskStatus(acc.account.status as Record<string, unknown>),
        lawyer: optionalPubkey((acc.account as any).lawyer),
        claimedAt: (acc.account as any).claimedAt
          ? new Date((acc.account as any).claimedAt.toNumber() * 1000)
          : null,
        deadline: (acc.account as any).deadline
          ? new Date((acc.account as any).deadline.toNumber() * 1000)
          : null,
        spvDocumentHash: (acc.account as any).spvDocumentHash
          ? "0x" + Buffer.from((acc.account as any).spvDocumentHash).toString("hex")
          : null,
      };
    });
    if (filter?.status) {
      tasks = tasks.filter((t) => t.status === filter.status);
    }
    // Sort by claimedAt desc where available, nulls last
    tasks.sort((a, b) => {
      const aTime = a.claimedAt?.getTime() ?? 0;
      const bTime = b.claimedAt?.getTime() ?? 0;
      return (pagination?.sortOrder === "asc") ? aTime - bTime : bTime - aTime;
    });
    if (!pagination) return { tasks, total: tasks.length };
    const result = paginate(tasks, pagination);
    return { tasks: result.items, total: result.total };
  }

  async createTask(assetId: string): Promise<LegalTask> {
    const program = getComplianceOnChainProgram();
    const oracle = getOracleKeypair();
    const assetIdBytes = Buffer.from(assetId.replace(/^0x/, ""), "hex");
    const [legalTaskPDA] = getLegalTaskPDA(assetIdBytes);
    const [assetPDA] = getAssetPDA(assetIdBytes);

    await program.methods
      .createLegalTask(Array.from(assetIdBytes) as any)
      .accountsPartial({
        legalTask: legalTaskPDA,
        asset: assetPDA,
        authority: oracle.publicKey,
        systemProgram: SYSTEM_PROGRAM_ID,
      })
      .signers([oracle])
      .rpc();

    return {
      assetId,
      status: LegalTaskStatus.Available,
      lawyer: null,
      claimedAt: null,
      deadline: null,
      spvDocumentHash: null,
    };
  }

  async claimTask(assetId: string, lawyer: string): Promise<void> {
    const program = getComplianceOnChainProgram();
    const oracle = getOracleKeypair();
    const assetIdBytes = Buffer.from(assetId.replace(/^0x/, ""), "hex");
    const [legalTaskPDA] = getLegalTaskPDA(assetIdBytes);

    await program.methods
      .claimLegalTask(Array.from(assetIdBytes) as any)
      .accountsPartial({
        legalTask: legalTaskPDA,
        lawyer: new PublicKey(lawyer),
        authority: oracle.publicKey,
      })
      .signers([oracle])
      .rpc();
  }

  async uploadDocuments(assetId: string, lawyer: string, spvDocumentHash: string): Promise<void> {
    const program = getComplianceOnChainProgram();
    const oracle = getOracleKeypair();
    const assetIdBytes = Buffer.from(assetId.replace(/^0x/, ""), "hex");
    const docHashBytes = Buffer.from(spvDocumentHash.replace(/^0x/, ""), "hex");
    const [legalTaskPDA] = getLegalTaskPDA(assetIdBytes);
    const [assetPDA] = getAssetPDA(assetIdBytes);

    await program.methods
      .uploadLegalDocuments(
        Array.from(assetIdBytes) as any,
        Array.from(docHashBytes) as any,
      )
      .accountsPartial({
        legalTask: legalTaskPDA,
        asset: assetPDA,
        lawyer: new PublicKey(lawyer),
        authority: oracle.publicKey,
      })
      .signers([oracle])
      .rpc();
  }

  async slashAndRequeue(assetId: string): Promise<void> {
    const program = getComplianceOnChainProgram();
    const oracle = getOracleKeypair();
    const assetIdBytes = Buffer.from(assetId.replace(/^0x/, ""), "hex");
    const [legalTaskPDA] = getLegalTaskPDA(assetIdBytes);

    await program.methods
      .slashAndRequeue(Array.from(assetIdBytes) as any)
      .accountsPartial({
        legalTask: legalTaskPDA,
        authority: oracle.publicKey,
      })
      .signers([oracle])
      .rpc();
  }

  async getTask(assetId: string): Promise<LegalTask | null> {
    try {
      const program = getComplianceOnChainProgram();
      const assetIdBytes = Buffer.from(assetId.replace(/^0x/, ""), "hex");
      const [legalTaskPDA] = getLegalTaskPDA(assetIdBytes);
      const account = await program.account.legalTask.fetch(legalTaskPDA);

      return {
        assetId,
        status: onChainLegalTaskStatus(account.status as Record<string, unknown>),
        lawyer: optionalPubkey((account as any).lawyer),
        claimedAt: (account as any).claimedAt
          ? new Date((account as any).claimedAt.toNumber() * 1000)
          : null,
        deadline: (account as any).deadline
          ? new Date((account as any).deadline.toNumber() * 1000)
          : null,
        spvDocumentHash: (account as any).spvDocumentHash
          ? "0x" + Buffer.from((account as any).spvDocumentHash).toString("hex")
          : null,
      };
    } catch {
      return null;
    }
  }
}

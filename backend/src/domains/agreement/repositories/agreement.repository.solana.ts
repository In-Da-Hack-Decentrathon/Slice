import { PublicKey } from "@solana/web3.js";
import type { IAgreementRepository, AgreementListFilter } from "./agreement.repository";
import type { Agreement, Payment } from "../entities/agreement";
import { AgreementStatus, AgreementType } from "../../../shared/types";
import type { PaginationParams } from "../../../shared/pagination";
import { sortByDate } from "../../../shared/pagination";
import { getAgreementPDA } from "../../../shared/pda";
import { getAgreementProgram, getExecutionProgram } from "../../../config/programs";
import { getCustodialKeypair } from "../../../shared/custodial-signer";
import { config } from "../../../config";
import BN from "bn.js";
import { hexFromU8Array } from "../../../shared/hex";

function onChainStatusToAgreementStatus(s: Record<string, unknown>): AgreementStatus {
  if ("proposed" in s) return AgreementStatus.Proposed;
  if ("acceptedAndLocked" in s) return AgreementStatus.AcceptedAndLocked;
  if ("executed" in s) return AgreementStatus.Executed;
  if ("expiredReverted" in s) return AgreementStatus.ExpiredReverted;
  if ("cancelled" in s) return AgreementStatus.Cancelled;
  if ("vetoed" in s) return AgreementStatus.Vetoed;
  if ("votingInProgress" in s) return AgreementStatus.VotingInProgress;
  return AgreementStatus.Proposed;
}

function onChainTypeToAgreementType(t: Record<string, unknown>): AgreementType {
  if ("directTransfer" in t) return AgreementType.DirectTransfer;
  if ("barter" in t) return AgreementType.Barter;
  if ("temporaryExchange" in t) return AgreementType.TemporaryExchange;
  if ("sale" in t) return AgreementType.Sale;
  if ("barterWithSurcharge" in t) return AgreementType.BarterWithSurcharge;
  if ("gift" in t) return AgreementType.Gift;
  if ("forcedTransfer" in t) return AgreementType.ForcedTransfer;
  return AgreementType.DirectTransfer;
}

function agreementTypeToAnchor(t: AgreementType): Record<string, object> {
  switch (t) {
    case AgreementType.DirectTransfer: return { directTransfer: {} };
    case AgreementType.Barter: return { barter: {} };
    case AgreementType.TemporaryExchange: return { temporaryExchange: {} };
    case AgreementType.Sale: return { sale: {} };
    case AgreementType.BarterWithSurcharge: return { barterWithSurcharge: {} };
    case AgreementType.Gift: return { gift: {} };
    case AgreementType.ForcedTransfer: return { forcedTransfer: {} };
    default: return { directTransfer: {} };
  }
}

function optionalBytesFromHex(hex: string | null): number[] | null {
  if (!hex) return null;
  return Array.from(Buffer.from(hex.replace(/^0x/, ""), "hex"));
}

function onChainPaymentToPayment(p: { amount: any; mint: any }): Payment {
  return {
    amount: BigInt(p.amount.toString()),
    mint: p.mint ? p.mint.toBase58() : null,
  };
}

function onChainForcedTransferReason(r: Record<string, unknown> | null | undefined): import("../../../shared/types").ForcedTransferReason | null {
  if (!r) return null;
  if ("incapacitation" in r) return "incapacitation" as any;
  if ("courtOrder" in r) return "court_order" as any;
  return null;
}

function onChainAgreementToAgreement(account: any, idHex: string): Agreement {
  return {
    agreementId: idHex,
    agreementType: onChainTypeToAgreementType(account.agreementType as Record<string, unknown>),
    partyA: account.partyA.toBase58(),
    partyB: account.partyB ? account.partyB.toBase58() : null,
    assetA: account.assetA ? hexFromU8Array(Array.from(account.assetA)) : null,
    assetB: account.assetB ? hexFromU8Array(Array.from(account.assetB)) : null,
    paymentA: onChainPaymentToPayment(account.paymentA),
    paymentB: onChainPaymentToPayment(account.paymentB),
    expirationTime: new Date(account.expirationTime.toNumber() * 1000),
    status: onChainStatusToAgreementStatus(account.status as Record<string, unknown>),
    // Addenda (off-chain only — no on-chain parent relationship)
    parentAgreementId: null,
    addendumType: null,
    isTerminated: account.isTerminated ?? false,
    // Forced transfer fields — read from chain when present
    forcedTransferReason: onChainForcedTransferReason(account.forcedTransferReason),
    proposedRecipient: account.proposedRecipient ? account.proposedRecipient.toBase58() : null,
    votingEnd: account.votingEnd ? new Date(account.votingEnd.toNumber() * 1000) : null,
    minVoters: account.minVoters ?? 0,
    approvalCount: account.approvalCount ?? 0,
    rejectionCount: account.rejectionCount ?? 0,
    createdAt: new Date(account.createdAt.toNumber() * 1000),
    updatedAt: new Date(account.updatedAt.toNumber() * 1000),
  };
}

export class SolanaAgreementRepository implements IAgreementRepository {
  async save(agreement: Agreement): Promise<void> {
    const program = getAgreementProgram();
    const partyAKeypair = await getCustodialKeypair(agreement.partyA);
    const idBytes = Buffer.from(agreement.agreementId.replace(/^0x/, ""), "hex");
    const [agrPDA] = getAgreementPDA(idBytes);

    const partyBPubkey = agreement.partyB ? new PublicKey(agreement.partyB) : null;
    const expirationTs = Math.floor(agreement.expirationTime.getTime() / 1000);

    await program.methods
      .createAgreement(
        Array.from(idBytes) as any,
        agreementTypeToAnchor(agreement.agreementType) as any,
        partyBPubkey,
        optionalBytesFromHex(agreement.assetA) as any,
        optionalBytesFromHex(agreement.assetB) as any,
        { amount: new BN(agreement.paymentA.amount.toString()), mint: agreement.paymentA.mint ? new PublicKey(agreement.paymentA.mint) : null } as any,
        { amount: new BN(agreement.paymentB.amount.toString()), mint: agreement.paymentB.mint ? new PublicKey(agreement.paymentB.mint) : null } as any,
        new BN(expirationTs) as any,
      )
      .accountsPartial({
        agreement: agrPDA,
        partyA: partyAKeypair.publicKey,
        systemProgram: new PublicKey("11111111111111111111111111111111"),
      })
      .signers([partyAKeypair])
      .rpc();
  }

  async findById(agreementId: string): Promise<Agreement | null> {
    try {
      const program = getAgreementProgram();
      const idBytes = Buffer.from(agreementId.replace(/^0x/, ""), "hex");
      const [agrPDA] = getAgreementPDA(idBytes);
      const account = await program.account.agreement.fetch(agrPDA);
      return onChainAgreementToAgreement(account, agreementId);
    } catch {
      return null;
    }
  }

  async findByParty(wallet: string): Promise<Agreement[]> {
    const { agreements } = await this.findAll({ partyWallet: wallet });
    return agreements;
  }

  async findByStatus(status: AgreementStatus): Promise<Agreement[]> {
    const { agreements } = await this.findAll({ status });
    return agreements;
  }

  async findByParent(_parentAgreementId: string): Promise<Agreement[]> {
    // Addenda are off-chain only — no on-chain parent relationship
    return [];
  }

  async findAll(filter?: AgreementListFilter, pagination?: PaginationParams): Promise<{ agreements: Agreement[]; total: number }> {
    const program = getAgreementProgram();
    const allAccounts = await program.account.agreement.all();

    let agreements = allAccounts.map((acc) => {
      const idHex = hexFromU8Array(Array.from(acc.account.agreementId));
      return onChainAgreementToAgreement(acc.account, idHex);
    });

    if (filter?.partyWallet) {
      agreements = agreements.filter((a) => a.partyA === filter.partyWallet || a.partyB === filter.partyWallet);
    }
    if (filter?.status) {
      agreements = agreements.filter((a) => a.status === filter.status);
    }
    if (filter?.type) {
      agreements = agreements.filter((a) => a.agreementType === filter.type);
    }
    if (filter?.assetId) {
      agreements = agreements.filter((a) => a.assetA === filter.assetId || a.assetB === filter.assetId);
    }

    const sorted = sortByDate(agreements, "createdAt", pagination?.sortOrder ?? "desc");
    if (!pagination) {
      return { agreements: sorted, total: sorted.length };
    }
    const total = sorted.length;
    const items = sorted.slice(pagination.offset, pagination.offset + pagination.limit);
    return { agreements: items, total };
  }

  async updateStatus(agreementId: string, status: AgreementStatus): Promise<void> {
    const agreement = await this.findById(agreementId);
    if (!agreement) throw new Error(`Agreement not found: ${agreementId}`);

    const idBytes = Buffer.from(agreementId.replace(/^0x/, ""), "hex");
    const [agrPDA] = getAgreementPDA(idBytes);

    if (status === AgreementStatus.AcceptedAndLocked) {
      const program = getAgreementProgram();
      const partyBKeypair = await getCustodialKeypair(agreement.partyB!);
      await program.methods
        .acceptAgreement()
        .accountsPartial({
          agreement: agrPDA,
          partyB: partyBKeypair.publicKey,
          systemProgram: new PublicKey("11111111111111111111111111111111"),
        })
        .signers([partyBKeypair])
        .rpc();
    } else if (status === AgreementStatus.Executed) {
      const execProgram = getExecutionProgram();
      const callerKeypair = await getCustodialKeypair(agreement.partyA);
      await execProgram.methods
        .executeAgreement()
        .accountsPartial({
          agreement: agrPDA,
          caller: callerKeypair.publicKey,
          agreementProgram: new PublicKey(config.programs.agreement),
        })
        .signers([callerKeypair])
        .rpc();
    } else if (status === AgreementStatus.ExpiredReverted) {
      const execProgram = getExecutionProgram();
      const { getOracleKeypair } = await import("../../../config/oracle");
      const caller = getOracleKeypair(); // anyone can call resolve_expired
      await execProgram.methods
        .resolveExpired()
        .accountsPartial({
          agreement: agrPDA,
          caller: caller.publicKey,
          agreementProgram: new PublicKey(config.programs.agreement),
        })
        .signers([caller])
        .rpc();
    }
  }

  async updatePartyB(agreementId: string, partyB: string): Promise<void> {
    // PartyB is set on-chain during acceptAgreement — no separate instruction
  }

  async updateVotingCounts(_agreementId: string, _approvalCount: number, _rejectionCount: number): Promise<void> {
    // Voting is off-chain only
  }

  async updateVotingEnd(_agreementId: string, _votingEnd: Date): Promise<void> {
    // Voting is off-chain only
  }

  async markTerminated(_agreementId: string): Promise<void> {
    // Termination via addendum is off-chain only
  }
}

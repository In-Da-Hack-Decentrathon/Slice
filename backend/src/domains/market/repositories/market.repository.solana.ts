import { PublicKey } from "@solana/web3.js";
import type { IMarketRepository } from "./market.repository";
import type { MarketConfig } from "../entities/market-config";
import type { SettlementBatch } from "../entities/settlement-batch";
import { SettlementStatus } from "../../../shared/types";
import { type PaginationParams, paginate } from "../../../shared/pagination";
import { getMarketConfigPDA, getSettlementBatchPDA, SYSTEM_PROGRAM_ID } from "../../../shared/pda";
import { getMarketProgram } from "../../../config/programs";
import { getOracleKeypair } from "../../../config/oracle";

function onChainSettlementStatus(s: Record<string, unknown>): SettlementStatus {
  if ("settled" in s) return SettlementStatus.Settled;
  if ("failed" in s) return SettlementStatus.Failed;
  return SettlementStatus.Pending;
}

export class SolanaMarketRepository implements IMarketRepository {
  async findAll(
    filter?: { paused?: boolean },
    pagination?: PaginationParams,
  ): Promise<{ markets: MarketConfig[]; total: number }> {
    const program = getMarketProgram();
    const allAccounts = await program.account.marketConfig.all();
    let markets: MarketConfig[] = allAccounts.map((acc) => ({
      fractionMint: acc.account.fractionMint.toBase58(),
      assetId: "0x" + Buffer.from(acc.account.assetId as number[]).toString("hex"),
      quoteMint: acc.account.quoteMint.toBase58(),
      settlementAuthority: acc.account.settlementAuthority.toBase58(),
      paused: acc.account.paused,
    }));
    if (filter?.paused !== undefined) {
      markets = markets.filter((m) => m.paused === filter.paused);
    }
    if (!pagination) return { markets, total: markets.length };
    const result = paginate(markets, pagination);
    return { markets: result.items, total: result.total };
  }

  async initializeMarket(
    fractionMint: string,
    assetId: string,
    quoteMint: string,
    settlementAuthority: string,
  ): Promise<MarketConfig> {
    const program = getMarketProgram();
    const oracle = getOracleKeypair();
    const fractionMintPk = new PublicKey(fractionMint);
    const assetIdBytes = Buffer.from(assetId.replace(/^0x/, ""), "hex");
    const quoteMintPk = new PublicKey(quoteMint);
    const settlementAuthorityPk = new PublicKey(settlementAuthority);
    const [marketConfigPDA] = getMarketConfigPDA(fractionMintPk);

    await program.methods
      .initializeMarket(
        fractionMintPk,
        Array.from(assetIdBytes) as any,
        quoteMintPk,
        settlementAuthorityPk,
      )
      .accountsPartial({
        marketConfig: marketConfigPDA,
        authority: oracle.publicKey,
        systemProgram: SYSTEM_PROGRAM_ID,
      })
      .signers([oracle])
      .rpc();

    return {
      fractionMint,
      assetId,
      quoteMint,
      settlementAuthority,
      paused: false,
    };
  }

  async settleTrades(
    fractionMint: string,
    batchId: string,
    tradesCount: number,
    totalVolume: number,
  ): Promise<void> {
    const program = getMarketProgram();
    const oracle = getOracleKeypair();
    const fractionMintPk = new PublicKey(fractionMint);
    const batchIdBytes = Buffer.from(batchId.replace(/^0x/, ""), "hex");
    const [marketConfigPDA] = getMarketConfigPDA(fractionMintPk);
    const [settlementBatchPDA] = getSettlementBatchPDA(fractionMintPk, batchIdBytes);

    await program.methods
      .settleTrades(
        Array.from(batchIdBytes) as any,
        tradesCount,
        totalVolume,
      )
      .accountsPartial({
        marketConfig: marketConfigPDA,
        settlementBatch: settlementBatchPDA,
        authority: oracle.publicKey,
        systemProgram: SYSTEM_PROGRAM_ID,
      })
      .signers([oracle])
      .rpc();
  }

  async pauseMarket(fractionMint: string, paused: boolean): Promise<void> {
    const program = getMarketProgram();
    const oracle = getOracleKeypair();
    const fractionMintPk = new PublicKey(fractionMint);
    const [marketConfigPDA] = getMarketConfigPDA(fractionMintPk);

    await program.methods
      .pauseMarket(paused)
      .accountsPartial({
        marketConfig: marketConfigPDA,
        authority: oracle.publicKey,
      })
      .signers([oracle])
      .rpc();
  }

  async getMarketConfig(fractionMint: string): Promise<MarketConfig | null> {
    try {
      const program = getMarketProgram();
      const fractionMintPk = new PublicKey(fractionMint);
      const [marketConfigPDA] = getMarketConfigPDA(fractionMintPk);
      const account = await program.account.marketConfig.fetch(marketConfigPDA);

      return {
        fractionMint: account.fractionMint.toBase58(),
        assetId: "0x" + Buffer.from(account.assetId as number[]).toString("hex"),
        quoteMint: account.quoteMint.toBase58(),
        settlementAuthority: account.settlementAuthority.toBase58(),
        paused: account.paused,
      };
    } catch {
      return null;
    }
  }

  async getSettlementBatch(fractionMint: string, batchId: string): Promise<SettlementBatch | null> {
    try {
      const program = getMarketProgram();
      const fractionMintPk = new PublicKey(fractionMint);
      const batchIdBytes = Buffer.from(batchId.replace(/^0x/, ""), "hex");
      const [settlementBatchPDA] = getSettlementBatchPDA(fractionMintPk, batchIdBytes);
      const account = await program.account.settlementBatch.fetch(settlementBatchPDA);

      return {
        fractionMint: account.fractionMint.toBase58(),
        batchId: "0x" + Buffer.from(account.batchId as number[]).toString("hex"),
        status: onChainSettlementStatus(account.status as Record<string, unknown>),
        tradesCount: account.tradesCount,
        totalVolume: account.totalVolume,
      };
    } catch {
      return null;
    }
  }
}

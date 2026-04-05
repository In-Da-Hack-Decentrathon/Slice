import { PublicKey } from "@solana/web3.js";
import type { IVaultRepository } from "./vault.repository";
import type { Vault } from "../entities/vault";
import { VaultStatus } from "../../../shared/types";
import { type PaginationParams, sortByDate, paginate } from "../../../shared/pagination";
import { getVaultPDA, getFractionMintPDA, getAssetPDA, SYSTEM_PROGRAM_ID } from "../../../shared/pda";
import { getVaultProgram } from "../../../config/programs";
import { getOracleKeypair } from "../../../config/oracle";
import { config } from "../../../config";
import BN from "bn.js";

const TOKEN_2022_PROGRAM_ID = new PublicKey(
  "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb",
);

function onChainStatusToVaultStatus(s: Record<string, unknown>): VaultStatus {
  if ("buyoutProposed" in s) return VaultStatus.BuyoutProposed;
  if ("dissolved" in s) return VaultStatus.Dissolved;
  return VaultStatus.Active;
}

export class SolanaVaultRepository implements IVaultRepository {
  async findAll(
    filter?: { status?: VaultStatus },
    pagination?: PaginationParams,
  ): Promise<{ vaults: Vault[]; total: number }> {
    const program = getVaultProgram();
    const allAccounts = await program.account.vault.all();
    let vaults: Vault[] = allAccounts.map((acc) => {
      const assetId = "0x" + Buffer.from(acc.account.assetId as number[]).toString("hex");
      return {
        assetId,
        owner: acc.account.owner.toBase58(),
        fractionMint: acc.account.fractionMint.toBase58(),
        totalSupply: (acc.account.totalSupply as any).toNumber?.() ?? Number(acc.account.totalSupply),
        tokenPriceLamports: (acc.account.tokenPriceLamports as any).toNumber?.() ?? Number(acc.account.tokenPriceLamports),
        status: onChainStatusToVaultStatus(acc.account.status as Record<string, unknown>),
        createdAt: new Date(((acc.account.createdAt as any).toNumber?.() ?? Number(acc.account.createdAt)) * 1000),
      };
    });
    if (filter?.status) {
      vaults = vaults.filter((v) => v.status === filter.status);
    }
    const sorted = sortByDate(vaults, "createdAt", pagination?.sortOrder ?? "desc");
    if (!pagination) return { vaults: sorted, total: sorted.length };
    const result = paginate(sorted, pagination);
    return { vaults: result.items, total: result.total };
  }

  async findByAssetId(assetId: string): Promise<Vault | null> {
    try {
      const program = getVaultProgram();
      const assetIdBytes = Buffer.from(assetId.replace(/^0x/, ""), "hex");
      const [vaultPDA] = getVaultPDA(assetIdBytes);
      const account = await program.account.vault.fetch(vaultPDA);

      return {
        assetId,
        owner: account.owner.toBase58(),
        fractionMint: account.fractionMint.toBase58(),
        totalSupply: (account.totalSupply as any).toNumber?.() ?? Number(account.totalSupply),
        tokenPriceLamports: (account.tokenPriceLamports as any).toNumber?.() ?? Number(account.tokenPriceLamports),
        status: onChainStatusToVaultStatus(account.status as Record<string, unknown>),
        createdAt: new Date(((account.createdAt as any).toNumber?.() ?? Number(account.createdAt)) * 1000),
      };
    } catch {
      return null;
    }
  }

  async initializeVault(assetId: string, totalSupply: number): Promise<Vault> {
    const program = getVaultProgram();
    const oracle = getOracleKeypair();
    const assetIdBytes = Buffer.from(assetId.replace(/^0x/, ""), "hex");
    const [vaultPDA] = getVaultPDA(assetIdBytes);
    const [fractionMintPDA] = getFractionMintPDA(assetIdBytes);
    const [assetPDA] = getAssetPDA(assetIdBytes);

    await (program.methods as any)
      .initializeVault(Array.from(assetIdBytes), new BN(totalSupply))
      .accountsPartial({
        vault: vaultPDA,
        fractionMint: fractionMintPDA,
        asset: assetPDA,
        assetRegistryProgram: new PublicKey(config.programs.assetRegistry),
        owner: oracle.publicKey,
        tokenProgram: TOKEN_2022_PROGRAM_ID,
        associatedTokenProgram: new PublicKey("ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"),
        systemProgram: SYSTEM_PROGRAM_ID,
      })
      .signers([oracle])
      .rpc();

    const vault = await this.findByAssetId(assetId);
    if (!vault) throw new Error("Vault account not found after initialization");
    return vault;
  }

  async dissolveVault(assetId: string): Promise<void> {
    const program = getVaultProgram();
    const oracle = getOracleKeypair();
    const assetIdBytes = Buffer.from(assetId.replace(/^0x/, ""), "hex");
    const [vaultPDA] = getVaultPDA(assetIdBytes);

    const [fractionMintPDA] = getFractionMintPDA(assetIdBytes);

    await (program.methods as any)
      .dissolveVault(Array.from(assetIdBytes))
      .accountsPartial({
        vault: vaultPDA,
        fractionMint: fractionMintPDA,
        authority: oracle.publicKey,
        tokenProgram: TOKEN_2022_PROGRAM_ID,
      })
      .signers([oracle])
      .rpc();
  }
}

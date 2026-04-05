import { PublicKey } from "@solana/web3.js";
import { eq, and } from "drizzle-orm";
import type { IKycAttestationRepository } from "./kyc-attestation.repository";
import type { KycAttestation } from "../entities/kyc-attestation";
import { KycProvider } from "../../../shared/types";
import { getKycAttestationPDA, getIdentityConfigPDA } from "../../../shared/pda";
import { getIdentityProgram } from "../../../config/programs";
import { getOracleKeypair } from "../../../config/oracle";
import { db } from "../../../db";
import { kycAttestations } from "../../../db/schema";
import { isCacheFresh } from "../../../shared/cache";
import { hexFromU8Array } from "../../../shared/hex";

const ALL_PROVIDERS = [KycProvider.Sumsub, KycProvider.BinanceKyc, KycProvider.Civic, KycProvider.Mock];

function kycProviderToAnchorEnum(provider: KycProvider): Record<string, object> {
  switch (provider) {
    case KycProvider.Sumsub: return { sumsub: {} };
    case KycProvider.BinanceKyc: return { binanceKyc: {} };
    case KycProvider.Civic: return { civic: {} };
    case KycProvider.Mock: return { mock: {} };
  }
}

function anchorProviderToKycProvider(p: Record<string, unknown>): KycProvider {
  if ("sumsub" in p) return KycProvider.Sumsub;
  if ("binanceKyc" in p) return KycProvider.BinanceKyc;
  if ("civic" in p) return KycProvider.Civic;
  return KycProvider.Mock;
}

export class SolanaKycAttestationRepository implements IKycAttestationRepository {
  async findByWalletAndProvider(wallet: string, provider: KycProvider): Promise<KycAttestation | null> {
    // Check DB cache
    const [cached] = await db
      .select()
      .from(kycAttestations)
      .where(and(eq(kycAttestations.wallet, wallet), eq(kycAttestations.provider, provider)))
      .limit(1);

    if (cached && isCacheFresh(cached.syncedAt)) {
      return {
        wallet: cached.wallet,
        provider: cached.provider as KycProvider,
        statusHash: cached.statusHash,
        verifiedAt: cached.verifiedAt,
        expiresAt: cached.expiresAt,
        isValid: cached.isValid,
      };
    }

    // Fetch from chain
    try {
      const walletPubkey = new PublicKey(wallet);
      const [pda] = getKycAttestationPDA(provider, walletPubkey);
      const program = getIdentityProgram();
      const account = await program.account.kycAttestation.fetch(pda);

      const attestation: KycAttestation = {
        wallet: account.wallet.toBase58(),
        provider: anchorProviderToKycProvider(account.provider as Record<string, unknown>),
        statusHash: hexFromU8Array(Array.from(account.statusHash)),
        verifiedAt: new Date(account.verifiedAt.toNumber() * 1000),
        expiresAt: new Date(account.expiresAt.toNumber() * 1000),
        isValid: account.isValid,
      };

      // Update cache
      await db
        .insert(kycAttestations)
        .values({
          wallet: attestation.wallet,
          provider: attestation.provider,
          statusHash: attestation.statusHash,
          verifiedAt: attestation.verifiedAt,
          expiresAt: attestation.expiresAt,
          isValid: attestation.isValid,
          syncedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: [kycAttestations.wallet, kycAttestations.provider],
          set: {
            statusHash: attestation.statusHash,
            verifiedAt: attestation.verifiedAt,
            expiresAt: attestation.expiresAt,
            isValid: attestation.isValid,
            syncedAt: new Date(),
          },
        });

      return attestation;
    } catch {
      return null;
    }
  }

  async findByWallet(wallet: string): Promise<KycAttestation[]> {
    const results: KycAttestation[] = [];
    for (const provider of ALL_PROVIDERS) {
      const att = await this.findByWalletAndProvider(wallet, provider);
      if (att) results.push(att);
    }
    return results;
  }

  async save(attestation: KycAttestation): Promise<void> {
    const program = getIdentityProgram();
    const oracle = getOracleKeypair();
    const walletPubkey = new PublicKey(attestation.wallet);
    const [kycPDA] = getKycAttestationPDA(attestation.provider, walletPubkey);
    const [configPDA] = getIdentityConfigPDA();

    const statusHashBytes = Array.from(Buffer.from(attestation.statusHash.replace(/^0x/, ""), "hex"));
    const expiresAtTs = Math.floor(attestation.expiresAt.getTime() / 1000);

    await program.methods
      .createKycAttestation(
        kycProviderToAnchorEnum(attestation.provider) as any,
        statusHashBytes as any,
        expiresAtTs as any,
      )
      .accountsPartial({
        kycAttestation: kycPDA,
        wallet: walletPubkey,
        config: configPDA,
        oracle: oracle.publicKey,
        systemProgram: new PublicKey("11111111111111111111111111111111"),
      })
      .signers([oracle])
      .rpc();

    // Cache
    await db
      .insert(kycAttestations)
      .values({
        wallet: attestation.wallet,
        provider: attestation.provider,
        statusHash: attestation.statusHash,
        verifiedAt: attestation.verifiedAt,
        expiresAt: attestation.expiresAt,
        isValid: attestation.isValid,
        syncedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [kycAttestations.wallet, kycAttestations.provider],
        set: {
          statusHash: attestation.statusHash,
          verifiedAt: attestation.verifiedAt,
          expiresAt: attestation.expiresAt,
          isValid: attestation.isValid,
          syncedAt: new Date(),
        },
      });
  }

  async revoke(wallet: string, provider: KycProvider): Promise<void> {
    const program = getIdentityProgram();
    const oracle = getOracleKeypair();
    const walletPubkey = new PublicKey(wallet);
    const [kycPDA] = getKycAttestationPDA(provider, walletPubkey);
    const [configPDA] = getIdentityConfigPDA();

    await program.methods
      .revokeKycAttestation(kycProviderToAnchorEnum(provider) as any)
      .accountsPartial({
        kycAttestation: kycPDA,
        wallet: walletPubkey,
        config: configPDA,
        oracle: oracle.publicKey,
      })
      .signers([oracle])
      .rpc();

    // Update cache
    await db
      .update(kycAttestations)
      .set({ isValid: false, syncedAt: new Date() })
      .where(and(eq(kycAttestations.wallet, wallet), eq(kycAttestations.provider, provider)));
  }
}

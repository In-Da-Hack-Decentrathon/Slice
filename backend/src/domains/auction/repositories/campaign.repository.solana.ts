import { PublicKey } from "@solana/web3.js";
import type { ICampaignRepository } from "./campaign.repository";
import type { FundingCampaign } from "../entities/funding-campaign";
import type { InvestorDeposit } from "../entities/investor-deposit";
import { CampaignStatus } from "../../../shared/types";
import { type PaginationParams, sortByDate, paginate } from "../../../shared/pagination";
import { getFundingCampaignPDA, getInvestorDepositPDA, getVaultPDA, SYSTEM_PROGRAM_ID } from "../../../shared/pda";
import { getAuctionProgram } from "../../../config/programs";
import { getOracleKeypair } from "../../../config/oracle";
import { getCustodialKeypair } from "../../../shared/custodial-signer";
import { config } from "../../../config";
import BN from "bn.js";

function onChainStatusToCampaignStatus(s: Record<string, unknown>): CampaignStatus {
  if ("funded" in s) return CampaignStatus.Funded;
  if ("failed" in s) return CampaignStatus.Failed;
  if ("settled" in s) return CampaignStatus.Settled;
  if ("cancelled" in s) return CampaignStatus.Cancelled;
  return CampaignStatus.Open;
}

export class SolanaCampaignRepository implements ICampaignRepository {
  async findAll(
    filter?: { status?: CampaignStatus },
    pagination?: PaginationParams,
  ): Promise<{ campaigns: FundingCampaign[]; total: number }> {
    const program = getAuctionProgram();
    const allAccounts = await program.account.fundingCampaign.all();
    let campaigns: FundingCampaign[] = allAccounts.map((acc) => {
      const assetId = "0x" + Buffer.from(acc.account.assetId as number[]).toString("hex");
      return {
        assetId,
        status: onChainStatusToCampaignStatus(acc.account.status as Record<string, unknown>),
        endTime: new Date((acc.account as any).endTime.toNumber() * 1000),
        fundingTarget: (acc.account as any).fundingTarget.toNumber(),
        totalRaised: (acc.account as any).totalRaised.toNumber(),
        paymentMint: (acc.account as any).paymentMint.toBase58(),
      };
    });
    if (filter?.status) {
      campaigns = campaigns.filter((c) => c.status === filter.status);
    }
    const sorted = sortByDate(campaigns, "endTime", pagination?.sortOrder ?? "desc");
    if (!pagination) return { campaigns: sorted, total: sorted.length };
    const result = paginate(sorted, pagination);
    return { campaigns: result.items, total: result.total };
  }

  async getCampaign(assetId: string): Promise<FundingCampaign | null> {
    try {
      const program = getAuctionProgram();
      const assetIdBuf = Buffer.from(assetId.replace(/^0x/, ""), "hex");
      const [pda] = getFundingCampaignPDA(assetIdBuf);
      const account = await program.account.fundingCampaign.fetch(pda);

      return {
        assetId,
        status: onChainStatusToCampaignStatus(account.status as Record<string, unknown>),
        endTime: new Date((account as any).endTime.toNumber() * 1000),
        fundingTarget: (account as any).fundingTarget.toNumber(),
        totalRaised: (account as any).totalRaised.toNumber(),
        paymentMint: (account as any).paymentMint.toBase58(),
      };
    } catch {
      return null;
    }
  }

  async getDeposit(assetId: string, investor: string): Promise<InvestorDeposit | null> {
    try {
      const program = getAuctionProgram();
      const assetIdBuf = Buffer.from(assetId.replace(/^0x/, ""), "hex");
      const investorPk = new PublicKey(investor);
      const [pda] = getInvestorDepositPDA(assetIdBuf, investorPk);
      const account = await program.account.investorDeposit.fetch(pda);

      return {
        assetId,
        investor,
        amount: (account as any).amount.toNumber(),
        isClaimed: (account as any).isClaimed,
        isRefunded: (account as any).isRefunded,
      };
    } catch {
      return null;
    }
  }

  async createCampaign(assetId: string, endTime: Date, paymentMint: string): Promise<FundingCampaign> {
    const program = getAuctionProgram();
    const oracle = getOracleKeypair();
    const assetIdBuf = Buffer.from(assetId.replace(/^0x/, ""), "hex");
    const [campaignPDA] = getFundingCampaignPDA(assetIdBuf);
    const endTimeTs = Math.floor(endTime.getTime() / 1000);

    const [vaultPDA] = getVaultPDA(assetIdBuf);

    await (program.methods as any)
      .createFundingCampaign(
        Array.from(assetIdBuf),
        new BN(endTimeTs),
        new PublicKey(paymentMint),
      )
      .accountsPartial({
        campaign: campaignPDA,
        vault: vaultPDA,
        vaultProgram: new PublicKey(config.programs.vault),
        seller: oracle.publicKey,
        systemProgram: SYSTEM_PROGRAM_ID,
      })
      .signers([oracle])
      .rpc();

    return (await this.getCampaign(assetId))!;
  }

  async invest(assetId: string, investor: string, amount: number): Promise<void> {
    const program = getAuctionProgram();
    const investorKeypair = await getCustodialKeypair(investor);
    const assetIdBuf = Buffer.from(assetId.replace(/^0x/, ""), "hex");
    const [campaignPDA] = getFundingCampaignPDA(assetIdBuf);
    const [depositPDA] = getInvestorDepositPDA(assetIdBuf, investorKeypair.publicKey);

    await program.methods
      .invest(
        Array.from(assetIdBuf) as any,
        new BN(amount) as any,
      )
      .accountsPartial({
        campaign: campaignPDA,
        deposit: depositPDA,
        investor: investorKeypair.publicKey,
        systemProgram: SYSTEM_PROGRAM_ID,
      })
      .signers([investorKeypair])
      .rpc();
  }

  async closeFunding(assetId: string): Promise<void> {
    const program = getAuctionProgram();
    const oracle = getOracleKeypair();
    const assetIdBuf = Buffer.from(assetId.replace(/^0x/, ""), "hex");
    const [campaignPDA] = getFundingCampaignPDA(assetIdBuf);

    await (program.methods as any)
      .closeFunding(Array.from(assetIdBuf))
      .accountsPartial({
        campaign: campaignPDA,
        caller: oracle.publicKey,
      })
      .signers([oracle])
      .rpc();
  }

  async refundInvestor(assetId: string, investor: string): Promise<void> {
    const program = getAuctionProgram();
    const oracle = getOracleKeypair();
    const assetIdBuf = Buffer.from(assetId.replace(/^0x/, ""), "hex");
    const investorPk = new PublicKey(investor);
    const [campaignPDA] = getFundingCampaignPDA(assetIdBuf);
    const [depositPDA] = getInvestorDepositPDA(assetIdBuf, investorPk);

    await (program.methods as any)
      .refundInvestor(Array.from(assetIdBuf))
      .accountsPartial({
        campaign: campaignPDA,
        deposit: depositPDA,
        investor: investorPk,
        caller: oracle.publicKey,
      })
      .signers([oracle])
      .rpc();
  }

  async listInvestors(assetId: string): Promise<InvestorDeposit[]> {
    const program = getAuctionProgram();
    const allAccounts = await program.account.investorDeposit.all();
    return allAccounts
      .filter((acc) => {
        const id = "0x" + Buffer.from(acc.account.assetId as number[]).toString("hex");
        return id === assetId;
      })
      .map((acc) => ({
        assetId,
        investor: (acc.account as any).investor.toBase58(),
        amount: (acc.account as any).amount.toNumber(),
        isClaimed: (acc.account as any).isClaimed,
        isRefunded: (acc.account as any).isRefunded,
      }));
  }
}

import type { ICampaignRepository } from "./campaign.repository";
import type { FundingCampaign } from "../entities/funding-campaign";
import type { InvestorDeposit } from "../entities/investor-deposit";
import { CampaignStatus } from "../../../shared/types";
import { type PaginationParams, sortByDate, paginate } from "../../../shared/pagination";

export class InMemoryCampaignRepository implements ICampaignRepository {
  private campaigns = new Map<string, FundingCampaign>();
  private deposits = new Map<string, InvestorDeposit>();

  async getCampaign(assetId: string): Promise<FundingCampaign | null> {
    return this.campaigns.get(assetId) ?? null;
  }

  async findAll(
    filter?: { status?: CampaignStatus },
    pagination?: PaginationParams,
  ): Promise<{ campaigns: FundingCampaign[]; total: number }> {
    let campaigns = Array.from(this.campaigns.values());
    if (filter?.status) {
      campaigns = campaigns.filter((c) => c.status === filter.status);
    }
    const sorted = sortByDate(campaigns, "endTime", pagination?.sortOrder ?? "desc");
    if (!pagination) return { campaigns: sorted, total: sorted.length };
    const result = paginate(sorted, pagination);
    return { campaigns: result.items, total: result.total };
  }

  async getDeposit(assetId: string, investor: string): Promise<InvestorDeposit | null> {
    return this.deposits.get(`${assetId}:${investor}`) ?? null;
  }

  /** Directly insert a pre-built campaign (for seeding). */
  seed(campaign: FundingCampaign): void {
    this.campaigns.set(campaign.assetId, { ...campaign });
  }

  async createCampaign(assetId: string, endTime: Date, paymentMint: string): Promise<FundingCampaign> {
    const campaign: FundingCampaign = {
      assetId,
      status: CampaignStatus.Open,
      endTime,
      fundingTarget: 0,
      totalRaised: 0,
      paymentMint,
    };
    this.campaigns.set(assetId, campaign);
    return campaign;
  }

  async invest(assetId: string, investor: string, amount: number): Promise<void> {
    const campaign = this.campaigns.get(assetId);
    if (!campaign) throw new Error(`Campaign not found: ${assetId}`);

    campaign.totalRaised += amount;

    const key = `${assetId}:${investor}`;
    const existing = this.deposits.get(key);
    if (existing) {
      existing.amount += amount;
    } else {
      this.deposits.set(key, {
        assetId,
        investor,
        amount,
        isClaimed: false,
        isRefunded: false,
      });
    }
  }

  async closeFunding(assetId: string): Promise<void> {
    const campaign = this.campaigns.get(assetId);
    if (!campaign) throw new Error(`Campaign not found: ${assetId}`);

    campaign.status = campaign.totalRaised >= campaign.fundingTarget
      ? CampaignStatus.Funded
      : CampaignStatus.Failed;
  }

  async listInvestors(assetId: string): Promise<InvestorDeposit[]> {
    return Array.from(this.deposits.values()).filter((d) => d.assetId === assetId);
  }

  /** Directly insert a pre-built deposit (for seeding). */
  seedDeposit(deposit: InvestorDeposit): void {
    this.deposits.set(`${deposit.assetId}:${deposit.investor}`, { ...deposit });
  }

  async refundInvestor(assetId: string, investor: string): Promise<void> {
    const key = `${assetId}:${investor}`;
    const deposit = this.deposits.get(key);
    if (!deposit) throw new Error(`Deposit not found: ${key}`);

    deposit.isRefunded = true;
  }
}

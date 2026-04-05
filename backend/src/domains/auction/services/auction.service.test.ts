import { describe, test, expect, beforeEach } from "bun:test";
import { AuctionService } from "./auction.service";
import { InMemoryCampaignRepository } from "../repositories/campaign.repository.mock";
import { InMemoryBuyoutRepository } from "../repositories/buyout.repository.mock";
import { CampaignStatus, BuyoutStatus } from "../../../shared/types";
import { NotFoundError } from "../../../shared/errors";

describe("AuctionService", () => {
  let service: AuctionService;

  beforeEach(() => {
    const campaignRepo = new InMemoryCampaignRepository();
    const buyoutRepo = new InMemoryBuyoutRepository();
    service = new AuctionService(campaignRepo, buyoutRepo);
  });

  // --- Campaign flow ---

  test("create campaign → status Open", async () => {
    const campaign = await service.createCampaign("asset1", new Date("2026-12-31"), "USDC_MINT");
    expect(campaign.status).toBe(CampaignStatus.Open);
    expect(campaign.assetId).toBe("asset1");
    expect(campaign.totalRaised).toBe(0);
    expect(campaign.paymentMint).toBe("USDC_MINT");
  });

  test("invest → increases totalRaised", async () => {
    await service.createCampaign("asset1", new Date("2026-12-31"), "USDC_MINT");
    await service.invest("asset1", "investor1", 500);
    await service.invest("asset1", "investor1", 300);

    const campaign = await service.getCampaign("asset1");
    expect(campaign.totalRaised).toBe(800);

    const deposit = await service.getDeposit("asset1", "investor1");
    expect(deposit.amount).toBe(800);
    expect(deposit.isRefunded).toBe(false);
  });

  test("closeFunding → Funded when target met (target=0)", async () => {
    await service.createCampaign("asset1", new Date("2026-12-31"), "USDC_MINT");
    await service.invest("asset1", "investor1", 100);
    await service.closeFunding("asset1");

    const campaign = await service.getCampaign("asset1");
    expect(campaign.status).toBe(CampaignStatus.Funded);
  });

  test("refundInvestor → sets isRefunded", async () => {
    await service.createCampaign("asset1", new Date("2026-12-31"), "USDC_MINT");
    await service.invest("asset1", "investor1", 100);
    await service.refundInvestor("asset1", "investor1");

    const deposit = await service.getDeposit("asset1", "investor1");
    expect(deposit.isRefunded).toBe(true);
  });

  // --- Buyout flow ---

  test("propose buyout → status Proposed", async () => {
    const buyout = await service.proposeBuyout("asset1", "buyout1", 100, new Date("2026-12-31"), 5000, "USDC_MINT");
    expect(buyout.status).toBe(BuyoutStatus.Proposed);
    expect(buyout.offerPerToken).toBe(100);
    expect(buyout.quorumBps).toBe(5000);
  });

  test("vote and finalize buyout → Accepted", async () => {
    await service.proposeBuyout("asset1", "buyout1", 100, new Date("2026-12-31"), 5000, "USDC_MINT");
    await service.voteBuyout("asset1", "buyout1", "voter1", true);
    await service.finalizeBuyout("asset1", "buyout1");

    const buyout = await service.getBuyout("asset1", "buyout1");
    expect(buyout.status).toBe(BuyoutStatus.Accepted);
  });

  test("vote reject and finalize buyout → Rejected", async () => {
    await service.proposeBuyout("asset1", "buyout1", 100, new Date("2026-12-31"), 5000, "USDC_MINT");
    await service.voteBuyout("asset1", "buyout1", "voter1", false);
    await service.finalizeBuyout("asset1", "buyout1");

    const buyout = await service.getBuyout("asset1", "buyout1");
    expect(buyout.status).toBe(BuyoutStatus.Rejected);
  });

  // --- NotFoundError cases ---

  test("getCampaign → NotFoundError for unknown", async () => {
    expect(service.getCampaign("unknown")).rejects.toBeInstanceOf(NotFoundError);
  });

  test("getDeposit → NotFoundError for unknown", async () => {
    expect(service.getDeposit("unknown", "investor")).rejects.toBeInstanceOf(NotFoundError);
  });

  test("getBuyout → NotFoundError for unknown", async () => {
    expect(service.getBuyout("unknown", "buyout")).rejects.toBeInstanceOf(NotFoundError);
  });

  test("getVote → NotFoundError for unknown", async () => {
    expect(service.getVote("unknown", "buyout", "voter")).rejects.toBeInstanceOf(NotFoundError);
  });
});

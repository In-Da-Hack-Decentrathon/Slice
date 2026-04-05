import { AuctionService } from "./services/auction.service";
import { InMemoryCampaignRepository } from "./repositories/campaign.repository.mock";
import { InMemoryBuyoutRepository } from "./repositories/buyout.repository.mock";
import { SolanaCampaignRepository } from "./repositories/campaign.repository.solana";
import { SolanaBuyoutRepository } from "./repositories/buyout.repository.solana";

export { AuctionService } from "./services/auction.service";
export { auctionRoutes } from "./routes/auction.routes";

export function createAuctionService(mode: string): {
  service: AuctionService;
  campaignRepo: InstanceType<typeof InMemoryCampaignRepository> | InstanceType<typeof SolanaCampaignRepository>;
  buyoutRepo: InstanceType<typeof InMemoryBuyoutRepository> | InstanceType<typeof SolanaBuyoutRepository>;
} {
  const campaignRepo = mode === "live" ? new SolanaCampaignRepository() : new InMemoryCampaignRepository();
  const buyoutRepo = mode === "live" ? new SolanaBuyoutRepository() : new InMemoryBuyoutRepository();
  return { service: new AuctionService(campaignRepo, buyoutRepo), campaignRepo, buyoutRepo };
}

import { MarketService } from "./services/market.service";
import { InMemoryMarketRepository } from "./repositories/market.repository.mock";
import { SolanaMarketRepository } from "./repositories/market.repository.solana";

export { MarketService } from "./services/market.service";
export { marketRoutes } from "./routes/market.routes";

export function createMarketService(mode: string) {
  const repo = mode === "live" ? new SolanaMarketRepository() : new InMemoryMarketRepository();
  return { service: new MarketService(repo), marketRepo: repo };
}

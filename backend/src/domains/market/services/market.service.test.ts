import { describe, test, expect, beforeEach } from "bun:test";
import { MarketService } from "./market.service";
import { InMemoryMarketRepository } from "../repositories/market.repository.mock";
import { NotFoundError } from "../../../shared/errors";
import { SettlementStatus } from "../../../shared/types";

describe("MarketService", () => {
  let service: MarketService;

  beforeEach(() => {
    service = new MarketService(new InMemoryMarketRepository());
  });

  test("initializeMarket creates and returns config", async () => {
    const config = await service.initializeMarket(
      "mint1",
      "asset1",
      "quote1",
      "authority1",
    );

    expect(config.fractionMint).toBe("mint1");
    expect(config.assetId).toBe("asset1");
    expect(config.quoteMint).toBe("quote1");
    expect(config.settlementAuthority).toBe("authority1");
    expect(config.paused).toBe(false);
  });

  test("getMarketConfig returns existing config", async () => {
    await service.initializeMarket("mint1", "asset1", "quote1", "authority1");
    const config = await service.getMarketConfig("mint1");

    expect(config.fractionMint).toBe("mint1");
    expect(config.assetId).toBe("asset1");
  });

  test("getMarketConfig throws NotFoundError for missing config", async () => {
    expect(service.getMarketConfig("nonexistent")).rejects.toBeInstanceOf(NotFoundError);
  });

  test("settleTrades creates batch with Settled status", async () => {
    await service.initializeMarket("mint1", "asset1", "quote1", "authority1");
    await service.settleTrades("mint1", "batch1", 10, 5000);

    const batch = await service.getSettlementBatch("mint1", "batch1");
    expect(batch.fractionMint).toBe("mint1");
    expect(batch.batchId).toBe("batch1");
    expect(batch.status).toBe(SettlementStatus.Settled);
    expect(batch.tradesCount).toBe(10);
    expect(batch.totalVolume).toBe(5000);
  });

  test("getSettlementBatch throws NotFoundError for missing batch", async () => {
    expect(service.getSettlementBatch("mint1", "missing")).rejects.toBeInstanceOf(NotFoundError);
  });

  test("pauseMarket toggles paused flag", async () => {
    await service.initializeMarket("mint1", "asset1", "quote1", "authority1");

    await service.pauseMarket("mint1", true);
    const paused = await service.getMarketConfig("mint1");
    expect(paused.paused).toBe(true);

    await service.pauseMarket("mint1", false);
    const unpaused = await service.getMarketConfig("mint1");
    expect(unpaused.paused).toBe(false);
  });
});

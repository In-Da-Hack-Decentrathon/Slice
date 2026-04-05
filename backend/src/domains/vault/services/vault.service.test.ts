import { describe, test, expect, beforeEach } from "bun:test";
import { VaultService } from "./vault.service";
import { InMemoryVaultRepository } from "../repositories/vault.repository.mock";
import { NotFoundError } from "../../../shared/errors";
import { VaultStatus } from "../../../shared/types";

describe("VaultService", () => {
  let service: VaultService;
  let repo: InMemoryVaultRepository;

  beforeEach(() => {
    repo = new InMemoryVaultRepository();
    service = new VaultService(repo);
  });

  test("initializeVault creates a vault with Active status", async () => {
    const vault = await service.initializeVault("0xabc123", 1000);

    expect(vault.assetId).toBe("0xabc123");
    expect(vault.totalSupply).toBe(1000);
    expect(vault.status).toBe(VaultStatus.Active);
    expect(vault.fractionMint).toBeTruthy();
  });

  test("getVault returns existing vault", async () => {
    await service.initializeVault("0xabc123", 500);

    const vault = await service.getVault("0xabc123");

    expect(vault.assetId).toBe("0xabc123");
    expect(vault.totalSupply).toBe(500);
  });

  test("getVault throws NotFoundError for missing vault", async () => {
    expect(service.getVault("0xnonexistent")).rejects.toThrow(NotFoundError);
  });

  test("dissolveVault changes status to Dissolved", async () => {
    await service.initializeVault("0xabc123", 1000);

    await service.dissolveVault("0xabc123");

    const vault = await service.getVault("0xabc123");
    expect(vault.status).toBe(VaultStatus.Dissolved);
  });
});

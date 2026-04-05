import { VaultService } from "./services/vault.service";
import { InMemoryVaultRepository } from "./repositories/vault.repository.mock";
import { SolanaVaultRepository } from "./repositories/vault.repository.solana";

export { VaultService } from "./services/vault.service";
export { vaultRoutes } from "./routes/vault.routes";

export function createVaultService(mode: string): { service: VaultService; vaultRepo: InstanceType<typeof InMemoryVaultRepository> | InstanceType<typeof SolanaVaultRepository> } {
  const repo = mode === "live" ? new SolanaVaultRepository() : new InMemoryVaultRepository();
  return { service: new VaultService(repo), vaultRepo: repo };
}

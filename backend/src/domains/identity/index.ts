import { IdentityService } from "./services/identity.service";
import { InMemoryUserRepository } from "./repositories/user.repository.mock";
import { InMemoryPublicKeyRepository } from "./repositories/public-key.repository.mock";
import { InMemoryKycAttestationRepository } from "./repositories/kyc-attestation.repository.mock";
import { InMemoryReputationRepository } from "./repositories/reputation.repository.mock";
import { SolanaUserRepository } from "./repositories/user.repository.solana";
import { SolanaPublicKeyRepository } from "./repositories/public-key.repository.solana";
import { SolanaKycAttestationRepository } from "./repositories/kyc-attestation.repository.solana";
import { SolanaReputationRepository } from "./repositories/reputation.repository.solana";
import { InMemoryAccountWalletRepository } from "../auth/repositories/account-wallet.repository.mock";
import { PgAccountWalletRepository } from "../auth/repositories/account-wallet.repository.pg";

export { IdentityService } from "./services/identity.service";
export { identityRoutes } from "./routes/identity.routes";

export type { IUserRepository } from "./repositories/user.repository";

export function createIdentityService(mode: string): { service: IdentityService; userRepo: import("./repositories/user.repository").IUserRepository } {
  const userRepo = mode === "live" ? new SolanaUserRepository() : new InMemoryUserRepository();
  const keyRepo = mode === "live" ? new SolanaPublicKeyRepository() : new InMemoryPublicKeyRepository();
  const kycRepo = mode === "live" ? new SolanaKycAttestationRepository() : new InMemoryKycAttestationRepository();
  const reputationRepo = mode === "live" ? new SolanaReputationRepository() : new InMemoryReputationRepository();
  // Always use PG for wallet lookups — auth persists to PG regardless of mode
  const walletRepo = new PgAccountWalletRepository();
  return { service: new IdentityService(userRepo, keyRepo, kycRepo, reputationRepo, walletRepo), userRepo };
}

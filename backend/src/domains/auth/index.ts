import { AuthService } from "./services/auth.service";
import { InMemoryAccountRepository } from "./repositories/account.repository.mock";
import { InMemorySessionRepository } from "./repositories/session.repository.mock";
import { InMemoryAccountWalletRepository } from "./repositories/account-wallet.repository.mock";
import { PgAccountRepository } from "./repositories/account.repository.pg";
import { PgSessionRepository } from "./repositories/session.repository.pg";
import { PgAccountWalletRepository } from "./repositories/account-wallet.repository.pg";

export { AuthService } from "./services/auth.service";
export { authRoutes, accountRoutes } from "./routes/auth.routes";

/** `onlyMock: true` uses in-memory stores (default dev). `false` persists accounts/sessions in PostgreSQL (run migrations). */
export function createAuthService(onlyMock: boolean): AuthService {
  if (onlyMock) {
    return new AuthService(
      new InMemoryAccountRepository(),
      new InMemorySessionRepository(),
      new InMemoryAccountWalletRepository(),
    );
  }
  return new AuthService(
    new PgAccountRepository(),
    new PgSessionRepository(),
    new PgAccountWalletRepository(),
  );
}

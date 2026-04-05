import type { Account } from "../entities/account";

export interface IAccountRepository {
  findById(id: string): Promise<Account | null>;
  findByEmail(email: string): Promise<Account | null>;
  findByWallet(wallet: string): Promise<Account | null>;
  /** Load account with all linked wallets populated. */
  findByIdWithWallets(id: string): Promise<Account | null>;
  /** Load account by email with all linked wallets populated. */
  findByEmailWithWallets(email: string): Promise<Account | null>;
  save(account: Account): Promise<void>;
  update(id: string, data: Partial<Account>): Promise<void>;
}

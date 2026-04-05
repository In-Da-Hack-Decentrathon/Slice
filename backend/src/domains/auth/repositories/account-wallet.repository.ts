import type { AccountWallet } from "../entities/account-wallet";

export interface IAccountWalletRepository {
  findByAccountId(accountId: string): Promise<AccountWallet[]>;
  findByWallet(wallet: string): Promise<AccountWallet | null>;
  save(wallet: AccountWallet): Promise<void>;
  delete(id: string): Promise<void>;
  setPrimary(accountId: string, walletId: string): Promise<void>;
  /** Look up the owning account's email by wallet address. */
  findEmailByWallet(wallet: string): Promise<string | null>;
  /** Search accounts by email prefix, returning account IDs + emails. */
  searchByEmailPrefix(prefix: string, limit: number, offset: number): Promise<{ accounts: { id: string; email: string }[]; total: number }>;
}

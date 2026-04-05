import type { IAccountRepository } from "./account.repository";
import type { Account } from "../entities/account";
import type { AccountWallet } from "../entities/account-wallet";

export class InMemoryAccountRepository implements IAccountRepository {
  private accounts = new Map<string, Account>();
  /** Injected externally in tests or by DI to resolve wallets for WithWallets methods. */
  wallets = new Map<string, AccountWallet>(); // walletId → AccountWallet

  async findById(id: string): Promise<Account | null> {
    return this.accounts.get(id) ?? null;
  }

  async findByEmail(email: string): Promise<Account | null> {
    return [...this.accounts.values()].find((a) => a.email === email) ?? null;
  }

  async findByWallet(wallet: string): Promise<Account | null> {
    return [...this.accounts.values()].find((a) => a.walletAddress === wallet) ?? null;
  }

  async findByIdWithWallets(id: string): Promise<Account | null> {
    const account = await this.findById(id);
    if (!account) return null;
    account.wallets = [...this.wallets.values()]
      .filter((w) => w.accountId === id)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
    return account;
  }

  async findByEmailWithWallets(email: string): Promise<Account | null> {
    const account = await this.findByEmail(email);
    if (!account) return null;
    account.wallets = [...this.wallets.values()]
      .filter((w) => w.accountId === account.id)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
    return account;
  }

  async save(account: Account): Promise<void> {
    this.accounts.set(account.id, { ...account });
  }

  async update(id: string, data: Partial<Account>): Promise<void> {
    const account = this.accounts.get(id);
    if (account) {
      Object.assign(account, data, { updatedAt: new Date() });
    }
  }
}

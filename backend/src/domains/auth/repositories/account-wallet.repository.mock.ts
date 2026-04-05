import type { IAccountWalletRepository } from "./account-wallet.repository";
import type { AccountWallet } from "../entities/account-wallet";

export class InMemoryAccountWalletRepository implements IAccountWalletRepository {
  private wallets = new Map<string, AccountWallet>();
  /** Set externally in tests to resolve wallet → email. */
  accountEmails = new Map<string, string>(); // accountId → email

  async findByAccountId(accountId: string): Promise<AccountWallet[]> {
    return [...this.wallets.values()]
      .filter((w) => w.accountId === accountId)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  }

  async findByWallet(wallet: string): Promise<AccountWallet | null> {
    return [...this.wallets.values()].find((w) => w.walletAddress === wallet) ?? null;
  }

  async save(wallet: AccountWallet): Promise<void> {
    this.wallets.set(wallet.id, { ...wallet });
  }

  async delete(id: string): Promise<void> {
    this.wallets.delete(id);
  }

  async setPrimary(accountId: string, walletId: string): Promise<void> {
    for (const w of this.wallets.values()) {
      if (w.accountId === accountId) {
        w.isPrimary = w.id === walletId;
      }
    }
  }

  async findEmailByWallet(wallet: string): Promise<string | null> {
    const aw = [...this.wallets.values()].find((w) => w.walletAddress === wallet);
    if (!aw) return null;
    return this.accountEmails.get(aw.accountId) ?? null;
  }

  async searchByEmailPrefix(
    prefix: string,
    limit: number,
    offset: number,
  ): Promise<{ accounts: { id: string; email: string }[]; total: number }> {
    const lowerPrefix = prefix.toLowerCase();
    const matched = [...this.accountEmails.entries()]
      .filter(([, email]) => email.toLowerCase().startsWith(lowerPrefix))
      .map(([id, email]) => ({ id, email }))
      .sort((a, b) => a.email.localeCompare(b.email));
    return {
      accounts: matched.slice(offset, offset + limit),
      total: matched.length,
    };
  }
}

import { eq, and, sql, ilike, count } from "drizzle-orm";
import { db } from "../../../db";
import { accountWallets, accounts } from "../../../db/schema";
import type { IAccountWalletRepository } from "./account-wallet.repository";
import type { AccountWallet } from "../entities/account-wallet";

function rowToAccountWallet(row: typeof accountWallets.$inferSelect): AccountWallet {
  return {
    id: row.id,
    accountId: row.accountId,
    walletAddress: row.walletAddress,
    walletType: row.walletType,
    encryptedSecretKey: row.encryptedSecretKey ?? null,
    isPrimary: row.isPrimary,
    createdAt: row.createdAt,
  };
}

export class PgAccountWalletRepository implements IAccountWalletRepository {
  async findByAccountId(accountId: string): Promise<AccountWallet[]> {
    const rows = await db
      .select()
      .from(accountWallets)
      .where(eq(accountWallets.accountId, accountId))
      .orderBy(accountWallets.createdAt);
    return rows.map(rowToAccountWallet);
  }

  async findByWallet(wallet: string): Promise<AccountWallet | null> {
    const [row] = await db
      .select()
      .from(accountWallets)
      .where(eq(accountWallets.walletAddress, wallet))
      .limit(1);
    return row ? rowToAccountWallet(row) : null;
  }

  async save(wallet: AccountWallet): Promise<void> {
    await db.insert(accountWallets).values({
      id: wallet.id,
      accountId: wallet.accountId,
      walletAddress: wallet.walletAddress,
      walletType: wallet.walletType,
      encryptedSecretKey: wallet.encryptedSecretKey,
      isPrimary: wallet.isPrimary,
      createdAt: wallet.createdAt,
    });
  }

  async delete(id: string): Promise<void> {
    await db.delete(accountWallets).where(eq(accountWallets.id, id));
  }

  async setPrimary(accountId: string, walletId: string): Promise<void> {
    await db.transaction(async (tx) => {
      // Unset all primary flags for this account
      await tx
        .update(accountWallets)
        .set({ isPrimary: false })
        .where(eq(accountWallets.accountId, accountId));
      // Set the target wallet as primary
      await tx
        .update(accountWallets)
        .set({ isPrimary: true })
        .where(and(eq(accountWallets.id, walletId), eq(accountWallets.accountId, accountId)));
    });
  }

  async findEmailByWallet(wallet: string): Promise<string | null> {
    const [row] = await db
      .select({ email: accounts.email })
      .from(accountWallets)
      .innerJoin(accounts, eq(accountWallets.accountId, accounts.id))
      .where(eq(accountWallets.walletAddress, wallet))
      .limit(1);
    return row?.email ?? null;
  }

  async searchByEmailPrefix(
    prefix: string,
    limit: number,
    offset: number,
  ): Promise<{ accounts: { id: string; email: string }[]; total: number }> {
    const pattern = `${prefix}%`;
    const [totalRow] = await db
      .select({ count: count() })
      .from(accounts)
      .where(ilike(accounts.email, pattern));
    const total = totalRow?.count ?? 0;

    const rows = await db
      .select({ id: accounts.id, email: accounts.email })
      .from(accounts)
      .where(ilike(accounts.email, pattern))
      .limit(limit)
      .offset(offset)
      .orderBy(accounts.email);

    return { accounts: rows, total };
  }
}

import { eq } from "drizzle-orm";
import { db } from "../../../db";
import { accounts, accountWallets } from "../../../db/schema";
import type { IAccountRepository } from "./account.repository";
import type { Account } from "../entities/account";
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

function rowToAccount(row: typeof accounts.$inferSelect): Account {
  return {
    id: row.id,
    email: row.email,
    authMethod: row.authMethod,
    totpSecret: row.totpSecret,
    totpVerified: row.totpVerified,
    walletAddress: row.walletAddress,
    walletType: row.walletType,
    encryptedSecretKey: row.encryptedSecretKey ?? null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export class PgAccountRepository implements IAccountRepository {
  async findById(id: string): Promise<Account | null> {
    const [row] = await db.select().from(accounts).where(eq(accounts.id, id)).limit(1);
    return row ? rowToAccount(row) : null;
  }

  async findByEmail(email: string): Promise<Account | null> {
    const [row] = await db.select().from(accounts).where(eq(accounts.email, email)).limit(1);
    return row ? rowToAccount(row) : null;
  }

  async findByWallet(wallet: string): Promise<Account | null> {
    const [row] = await db.select().from(accounts).where(eq(accounts.walletAddress, wallet)).limit(1);
    return row ? rowToAccount(row) : null;
  }

  async findByIdWithWallets(id: string): Promise<Account | null> {
    const account = await this.findById(id);
    if (!account) return null;
    const walletRows = await db
      .select()
      .from(accountWallets)
      .where(eq(accountWallets.accountId, id))
      .orderBy(accountWallets.createdAt);
    account.wallets = walletRows.map(rowToAccountWallet);
    return account;
  }

  async findByEmailWithWallets(email: string): Promise<Account | null> {
    const account = await this.findByEmail(email);
    if (!account) return null;
    const walletRows = await db
      .select()
      .from(accountWallets)
      .where(eq(accountWallets.accountId, account.id))
      .orderBy(accountWallets.createdAt);
    account.wallets = walletRows.map(rowToAccountWallet);
    return account;
  }

  async save(account: Account): Promise<void> {
    await db.insert(accounts).values({
      id: account.id,
      email: account.email,
      authMethod: account.authMethod,
      totpSecret: account.totpSecret,
      totpVerified: account.totpVerified,
      walletAddress: account.walletAddress,
      walletType: account.walletType,
      encryptedSecretKey: account.encryptedSecretKey,
      createdAt: account.createdAt,
      updatedAt: account.updatedAt,
    });
  }

  async update(id: string, data: Partial<Account>): Promise<void> {
    const patch: Partial<typeof accounts.$inferInsert> = { updatedAt: new Date() };
    if (data.email !== undefined) patch.email = data.email;
    if (data.authMethod !== undefined) patch.authMethod = data.authMethod;
    if (data.totpSecret !== undefined) patch.totpSecret = data.totpSecret;
    if (data.totpVerified !== undefined) patch.totpVerified = data.totpVerified;
    if (data.walletAddress !== undefined) patch.walletAddress = data.walletAddress;
    if (data.walletType !== undefined) patch.walletType = data.walletType;
    await db.update(accounts).set(patch).where(eq(accounts.id, id));
  }
}

import { eq } from "drizzle-orm";
import { db } from "../../../db";
import { sessions } from "../../../db/schema";
import type { ISessionRepository } from "./session.repository";
import type { Session } from "../entities/session";

function rowToSession(row: typeof sessions.$inferSelect): Session {
  return {
    token: row.token,
    accountId: row.accountId,
    walletAddress: row.walletAddress,
    connectedCluster: row.connectedCluster ?? null,
    expiresAt: row.expiresAt,
    createdAt: row.createdAt,
  };
}

export class PgSessionRepository implements ISessionRepository {
  async findByToken(token: string): Promise<Session | null> {
    const [row] = await db.select().from(sessions).where(eq(sessions.token, token)).limit(1);
    if (!row) return null;
    if (row.expiresAt.getTime() < Date.now()) {
      await db.delete(sessions).where(eq(sessions.token, token));
      return null;
    }
    return rowToSession(row);
  }

  async save(session: Session): Promise<void> {
    await db.insert(sessions).values({
      token: session.token,
      accountId: session.accountId,
      walletAddress: session.walletAddress,
      connectedCluster: session.connectedCluster,
      expiresAt: session.expiresAt,
      createdAt: session.createdAt,
    });
  }

  async deleteByToken(token: string): Promise<void> {
    await db.delete(sessions).where(eq(sessions.token, token));
  }

  async deleteByAccountId(accountId: string): Promise<void> {
    await db.delete(sessions).where(eq(sessions.accountId, accountId));
  }
}

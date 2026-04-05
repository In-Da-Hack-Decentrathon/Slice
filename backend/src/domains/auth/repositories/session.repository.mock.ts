import type { ISessionRepository } from "./session.repository";
import type { Session } from "../entities/session";

export class InMemorySessionRepository implements ISessionRepository {
  private sessions = new Map<string, Session>();

  async findByToken(token: string): Promise<Session | null> {
    const session = this.sessions.get(token);
    if (session && session.expiresAt.getTime() < Date.now()) {
      this.sessions.delete(token);
      return null;
    }
    return session ?? null;
  }

  async save(session: Session): Promise<void> {
    this.sessions.set(session.token, { ...session });
  }

  async deleteByToken(token: string): Promise<void> {
    this.sessions.delete(token);
  }

  async deleteByAccountId(accountId: string): Promise<void> {
    for (const [token, session] of this.sessions) {
      if (session.accountId === accountId) {
        this.sessions.delete(token);
      }
    }
  }
}

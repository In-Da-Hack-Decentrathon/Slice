import type { Session } from "../entities/session";

export interface ISessionRepository {
  findByToken(token: string): Promise<Session | null>;
  save(session: Session): Promise<void>;
  deleteByToken(token: string): Promise<void>;
  deleteByAccountId(accountId: string): Promise<void>;
}

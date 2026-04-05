import type { IUserRepository, UserSearchParams } from "./user.repository";
import type { User } from "../entities/user";
import type { Role } from "../../../shared/types";

export class InMemoryUserRepository implements IUserRepository {
  private users = new Map<string, User>();

  async findByWallet(wallet: string, _opts?: { withoutCache?: boolean }): Promise<User | null> {
    return this.users.get(wallet) ?? null;
  }

  async save(user: User): Promise<void> {
    this.users.set(user.wallet, { ...user });
  }

  async updateRole(wallet: string, role: Role): Promise<void> {
    const user = this.users.get(wallet);
    if (user) {
      user.role = role;
    }
  }

  async findByRole(role: Role): Promise<User[]> {
    return [...this.users.values()].filter((u) => u.role === role);
  }

  async search(params: UserSearchParams): Promise<{ users: User[]; total: number }> {
    let list = [...this.users.values()];

    if (params.q) {
      const q = params.q.toLowerCase();
      list = list.filter(
        (u) =>
          (u.name && u.name.toLowerCase().includes(q)) ||
          u.wallet.toLowerCase().startsWith(q),
      );
    }

    if (params.role) {
      list = list.filter((u) => u.role === params.role);
    }

    list.sort((a, b) => {
      const aTime = a.createdAt.getTime();
      const bTime = b.createdAt.getTime();
      return params.sortOrder === "asc" ? aTime - bTime : bTime - aTime;
    });

    const total = list.length;
    const users = list.slice(params.offset, params.offset + params.limit);
    return { users, total };
  }

  async findAll(params: { role?: Role; limit: number; offset: number; sortOrder: "asc" | "desc" }): Promise<{ users: User[]; total: number }> {
    let list = [...this.users.values()];

    if (params.role) {
      list = list.filter((u) => u.role === params.role);
    }

    list.sort((a, b) => {
      const aTime = a.createdAt.getTime();
      const bTime = b.createdAt.getTime();
      return params.sortOrder === "asc" ? aTime - bTime : bTime - aTime;
    });

    const total = list.length;
    const users = list.slice(params.offset, params.offset + params.limit);
    return { users, total };
  }
}

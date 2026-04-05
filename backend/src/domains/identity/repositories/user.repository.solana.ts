import { PublicKey } from "@solana/web3.js";
import { eq, ilike, like, or, count, sql, asc, desc } from "drizzle-orm";
import type { IUserRepository, UserSearchParams } from "./user.repository";
import type { User } from "../entities/user";
import { Role } from "../../../shared/types";
import { onChainRoleToRole, roleToAnchorEnum } from "../../../shared/anchor-mappers";
import { getUserPDA, getIdentityConfigPDA } from "../../../shared/pda";
import { getIdentityProgram } from "../../../config/programs";
import { getOracleKeypair } from "../../../config/oracle";
import { db } from "../../../db";
import { usersCache } from "../../../db/schema";
import { isCacheFresh } from "../../../shared/cache";
import { hexFromU8Array } from "../../../shared/hex";

export class SolanaUserRepository implements IUserRepository {
  async findByWallet(wallet: string, opts?: { withoutCache?: boolean }): Promise<User | null> {
    // Check DB cache first
    const [cached] = await db
      .select()
      .from(usersCache)
      .where(eq(usersCache.wallet, wallet))
      .limit(1);

    if (cached && isCacheFresh(cached.syncedAt, opts)) {
      return {
        wallet: cached.wallet,
        nameHash: cached.nameHash ?? "",
        role: cached.role as Role,
        createdAt: cached.createdAt,
      };
    }

    // Fetch from chain
    try {
      const walletPubkey = new PublicKey(wallet);
      const [userPDA] = getUserPDA(walletPubkey);
      const program = getIdentityProgram();
      const account = await program.account.user.fetch(userPDA);

      const user: User = {
        wallet: account.wallet.toBase58(),
        nameHash: hexFromU8Array(Array.from(account.nameHash)),
        role: onChainRoleToRole(account.role as Record<string, unknown>),
        createdAt: new Date(account.createdAt.toNumber() * 1000),
      };

      // Update cache
      await db
        .insert(usersCache)
        .values({
          wallet: user.wallet,
          nameHash: user.nameHash,
          role: user.role,
          createdAt: user.createdAt,
          syncedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: usersCache.wallet,
          set: { nameHash: user.nameHash, role: user.role, createdAt: user.createdAt, syncedAt: new Date() },
        });

      return user;
    } catch {
      return null;
    }
  }

  async save(user: User): Promise<void> {
    const program = getIdentityProgram();
    const oracle = getOracleKeypair();
    const walletPubkey = new PublicKey(user.wallet);
    const [userPDA] = getUserPDA(walletPubkey);
    const [configPDA] = getIdentityConfigPDA();

    const nameHashBytes = Buffer.from(user.nameHash.replace(/^0x/, ""), "hex");
    const nameHashArray = Array.from(nameHashBytes);

    await program.methods
      .registerUser(nameHashArray as any)
      .accountsPartial({
        user: userPDA,
        wallet: walletPubkey,
        config: configPDA,
        oracle: oracle.publicKey,
        systemProgram: new PublicKey("11111111111111111111111111111111"),
      })
      .signers([oracle])
      .rpc();

    // Cache in DB
    await db
      .insert(usersCache)
      .values({
        wallet: user.wallet,
        nameHash: user.nameHash,
        role: user.role,
        createdAt: user.createdAt,
        syncedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: usersCache.wallet,
        set: { nameHash: user.nameHash, role: user.role, createdAt: user.createdAt, syncedAt: new Date() },
      });
  }

  async updateRole(wallet: string, role: Role): Promise<void> {
    const program = getIdentityProgram();
    const oracle = getOracleKeypair();
    const walletPubkey = new PublicKey(wallet);
    const [userPDA] = getUserPDA(walletPubkey);
    const [configPDA] = getIdentityConfigPDA();

    const anchorRole = roleToAnchorEnum(role);

    await program.methods
      .grantRole(anchorRole as any)
      .accountsPartial({
        user: userPDA,
        config: configPDA,
        oracle: oracle.publicKey,
      })
      .signers([oracle])
      .rpc();

    // Update cache
    await db
      .update(usersCache)
      .set({ role, syncedAt: new Date() })
      .where(eq(usersCache.wallet, wallet));
  }

  async findByRole(role: Role): Promise<User[]> {
    const program = getIdentityProgram();

    // Use getProgramAccounts to find all users, then filter by role
    const allAccounts = await program.account.user.all();

    return allAccounts
      .filter((acc) => {
        const r = onChainRoleToRole(acc.account.role as Record<string, unknown>);
        return r === role;
      })
      .map((acc) => ({
        wallet: acc.account.wallet.toBase58(),
        nameHash: hexFromU8Array(Array.from(acc.account.nameHash)),
        role: onChainRoleToRole(acc.account.role as Record<string, unknown>),
        createdAt: new Date(acc.account.createdAt.toNumber() * 1000),
      }));
  }

  async search(params: UserSearchParams): Promise<{ users: User[]; total: number }> {
    const conditions = [];

    if (params.q) {
      conditions.push(
        or(
          ilike(usersCache.name, `%${params.q}%`),
          like(usersCache.wallet, `${params.q}%`),
        ),
      );
    }

    if (params.role) {
      conditions.push(eq(usersCache.role, params.role));
    }

    const where = conditions.length > 0
      ? sql`${sql.join(conditions.map((c) => sql`(${c})`), sql` AND `)}`
      : undefined;

    const [totalRow] = await db
      .select({ value: count() })
      .from(usersCache)
      .where(where);

    const rows = await db
      .select()
      .from(usersCache)
      .where(where)
      .orderBy(params.sortOrder === "asc" ? asc(usersCache.createdAt) : desc(usersCache.createdAt))
      .limit(params.limit)
      .offset(params.offset);

    const users: User[] = rows.map((r) => ({
      wallet: r.wallet,
      nameHash: r.nameHash ?? "",
      name: r.name ?? undefined,
      role: r.role as Role,
      createdAt: r.createdAt,
    }));

    return { users, total: totalRow?.value ?? 0 };
  }

  async findAll(params: { role?: Role; limit: number; offset: number; sortOrder: "asc" | "desc" }): Promise<{ users: User[]; total: number }> {
    const where = params.role ? eq(usersCache.role, params.role) : undefined;

    const [totalRow] = await db
      .select({ value: count() })
      .from(usersCache)
      .where(where);

    const rows = await db
      .select()
      .from(usersCache)
      .where(where)
      .orderBy(params.sortOrder === "asc" ? asc(usersCache.createdAt) : desc(usersCache.createdAt))
      .limit(params.limit)
      .offset(params.offset);

    const users: User[] = rows.map((r) => ({
      wallet: r.wallet,
      nameHash: r.nameHash ?? "",
      name: r.name ?? undefined,
      role: r.role as Role,
      createdAt: r.createdAt,
    }));

    return { users, total: totalRow?.value ?? 0 };
  }
}

import { db } from "../db";
import { usersCache } from "../db/schema";
import { config } from "../config";
import type { Role } from "../shared/types";
import { log } from "../shared/logger";

/**
 * Bulk-sync all on-chain users into the `usersCache` PostgreSQL table.
 *
 * In live mode, fetches every User PDA via `program.account.user.all()`
 * and upserts into `usersCache` so that search/findAll/by-role queries
 * are always backed by fresh data.
 *
 * Skipped in mock mode (in-memory repos don't need DB cache).
 */
export async function syncUsersCache(): Promise<void> {
  if (config.onlyMock) return;

  log.info("[users-sync] Syncing all users from chain into DB cache...");

  try {
    const { getIdentityProgram } = await import("../config/programs");
    const { onChainRoleToRole } = await import("../shared/anchor-mappers");
    const { hexFromU8Array } = await import("../shared/hex");
    const program = getIdentityProgram();

    const allAccounts = await program.account.user.all();
    log.info(`[users-sync] Fetched ${allAccounts.length} users from chain`);

    if (allAccounts.length === 0) return;

    // Batch upsert in chunks to avoid overwhelming the DB
    const CHUNK_SIZE = 100;
    let upserted = 0;

    for (let i = 0; i < allAccounts.length; i += CHUNK_SIZE) {
      const chunk = allAccounts.slice(i, i + CHUNK_SIZE);

      for (const acc of chunk) {
        const wallet = acc.account.wallet.toBase58();
        const nameHash = hexFromU8Array(Array.from(acc.account.nameHash));
        const role = onChainRoleToRole(acc.account.role as Record<string, unknown>) as Role;
        const createdAt = new Date(acc.account.createdAt.toNumber() * 1000);

        await db
          .insert(usersCache)
          .values({ wallet, nameHash, role, createdAt, syncedAt: new Date() })
          .onConflictDoUpdate({
            target: usersCache.wallet,
            set: { nameHash, role, createdAt, syncedAt: new Date() },
          });
        upserted++;
      }
    }

    log.info(`[users-sync] Upserted ${upserted} users into cache`);
  } catch (err) {
    log.error("[users-sync] Error", { error: err instanceof Error ? err.message : String(err) });
  }
}

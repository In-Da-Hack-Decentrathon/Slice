#!/usr/bin/env bun
/**
 * CLI tool for managing frontend API keys.
 *
 * Usage:
 *   bun run cli:keys list                      # list all keys (paginated)
 *   bun run cli:keys list --page 2             # page 2
 *   bun run cli:keys create "frontend-prod"    # create key (365 days)
 *   bun run cli:keys create "mobile" --days 30 # custom expiry
 *   bun run cli:keys delete <id>               # deactivate key
 *   bun run cli:keys info <id>                 # show key details
 */

import { db } from "../db";
import { apiKeys } from "../db/schema";
import { eq, desc, sql } from "drizzle-orm";

const PAGE_SIZE = 10;
const DEFAULT_TTL_DAYS = 365;

const [command, ...args] = process.argv.slice(2);

async function list() {
  const pageFlag = args.indexOf("--page");
  const page = pageFlag !== -1 ? Number(args[pageFlag + 1]) : 1;
  const offset = (page - 1) * PAGE_SIZE;

  const [countRow] = await db.select({ count: sql<number>`count(*)` }).from(apiKeys);
  const total = Number(countRow?.count ?? 0);
  const totalPages = Math.ceil(total / PAGE_SIZE);

  const rows = await db
    .select()
    .from(apiKeys)
    .orderBy(desc(apiKeys.createdAt))
    .limit(PAGE_SIZE)
    .offset(offset);

  console.log(`\n  API Keys (page ${page}/${totalPages}, total: ${total})\n`);
  console.log(
    "  " +
    "ID".padEnd(38) +
    "Name".padEnd(22) +
    "Active".padEnd(9) +
    "Expires".padEnd(22) +
    "Last Used"
  );
  console.log("  " + "─".repeat(110));

  for (const row of rows) {
    const expired = row.expiresAt < new Date();
    const status = !row.isActive ? "NO" : expired ? "EXPIRED" : "YES";
    console.log(
      "  " +
      row.id.padEnd(38) +
      (row.name ?? "").padEnd(22) +
      status.padEnd(9) +
      row.expiresAt.toISOString().slice(0, 19).padEnd(22) +
      (row.lastUsedAt?.toISOString().slice(0, 19) ?? "never")
    );
  }

  if (total === 0) console.log("  (no keys found)");
  console.log();
}

async function create() {
  const name = args[0];
  if (!name) {
    console.error("Usage: bun run cli:keys create <name> [--days N]");
    process.exit(1);
  }

  const daysFlag = args.indexOf("--days");
  const days = daysFlag !== -1 ? Number(args[daysFlag + 1]) : DEFAULT_TTL_DAYS;

  const key = `dk_${crypto.randomUUID().replace(/-/g, "")}`;
  const expiresAt = new Date(Date.now() + days * 86400000);

  const [row] = await db
    .insert(apiKeys)
    .values({ name, key, expiresAt })
    .returning();

  if (!row) {
    console.error("\n  Failed to create API key.\n");
    process.exit(1);
  }

  console.log("\n  API Key Created\n");
  console.log(`  ID:       ${row.id}`);
  console.log(`  Name:     ${row.name}`);
  console.log(`  Key:      ${row.key}`);
  console.log(`  Expires:  ${row.expiresAt.toISOString().slice(0, 10)} (${days} days)`);
  console.log(`\n  Use this key in X-API-Key header. Store it securely — it won't be shown again.\n`);
}

async function deleteKey() {
  const id = args[0];
  if (!id) {
    console.error("Usage: bun run cli:keys delete <id>");
    process.exit(1);
  }

  const [row] = await db
    .update(apiKeys)
    .set({ isActive: false })
    .where(eq(apiKeys.id, id))
    .returning();

  if (!row) {
    console.error(`\n  Key not found: ${id}\n`);
    process.exit(1);
  }

  console.log(`\n  Deactivated key: ${row.name} (${row.id})\n`);
}

async function info() {
  const id = args[0];
  if (!id) {
    console.error("Usage: bun run cli:keys info <id>");
    process.exit(1);
  }

  const [row] = await db
    .select()
    .from(apiKeys)
    .where(eq(apiKeys.id, id))
    .limit(1);

  if (!row) {
    console.error(`\n  Key not found: ${id}\n`);
    process.exit(1);
  }

  const expired = row.expiresAt < new Date();
  const status = !row.isActive ? "DEACTIVATED" : expired ? "EXPIRED" : "ACTIVE";

  console.log("\n  API Key Details\n");
  console.log(`  ID:         ${row.id}`);
  console.log(`  Name:       ${row.name}`);
  console.log(`  Key:        ${row.key.slice(0, 8)}...${"*".repeat(24)}`);
  console.log(`  Status:     ${status}`);
  console.log(`  Created:    ${row.createdAt.toISOString()}`);
  console.log(`  Expires:    ${row.expiresAt.toISOString()}`);
  console.log(`  Last Used:  ${row.lastUsedAt?.toISOString() ?? "never"}`);
  console.log();
}

async function run() {
  switch (command) {
    case "list":
      await list();
      break;
    case "create":
      await create();
      break;
    case "delete":
      await deleteKey();
      break;
    case "info":
      await info();
      break;
    default:
      console.log(`
  API Key Management CLI

  Commands:
    list                        List all keys (paginated)
    list --page N               Show page N
    create <name>               Create key (365 days default)
    create <name> --days N      Create key with custom TTL
    delete <id>                 Deactivate key
    info <id>                   Show key details

  Examples:
    bun run cli:keys create "frontend-prod"
    bun run cli:keys create "mobile-app" --days 30
    bun run cli:keys list
    bun run cli:keys delete 550e8400-e29b-41d4-a716-446655440000
`);
  }

  process.exit(0);
}

run().catch((err) => {
  console.error("Error:", err.message);
  process.exit(1);
});

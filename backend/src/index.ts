import { app, agreementServiceRef } from "./app";
import { config } from "./config";
import { startVotingSyncJob } from "./jobs/sync-active-votings";
import { syncUsersCache } from "./jobs/sync-users-cache";
import { db } from "./db";
import { log } from "./shared/logger";

const port = config.port;

app.listen({ port, hostname: "0.0.0.0" });

log.info(`Server running at http://localhost:${port}`);
log.info(`Swagger UI at http://localhost:${port}/docs`);
log.info(`MCP Streamable HTTP at http://localhost:${port}/mcp`);

// Startup sync: populate DB caches from blockchain (live mode only)
syncUsersCache();

// Background jobs
startVotingSyncJob(agreementServiceRef, db);

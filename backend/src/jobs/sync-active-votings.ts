import type { AgreementService } from "../domains/agreement/services/agreement.service";
import type { Database } from "../db";
import { activeVotings } from "../db/schema";
import { AgreementStatus } from "../shared/types";
import { config } from "../config";
import { log } from "../shared/logger";

/**
 * Periodically scans for active votings (ForcedTransfer with VotingInProgress)
 * and caches them in PostgreSQL for fast querying by verifiers.
 */
export function startVotingSyncJob(
  agreementService: AgreementService,
  db: Database,
) {
  async function sync() {
    try {
      log.info("[voting-sync] Scanning for active votings...");

      const agreements = await agreementService.getAgreementsByStatus(
        AgreementStatus.VotingInProgress,
      );

      // Clear and re-insert
      await db.delete(activeVotings);

      if (agreements.length === 0) {
        log.info("[voting-sync] No active votings found");
        return;
      }

      const rows = agreements.map((a) => ({
        agreementId: a.agreementId,
        assetId: a.assetA ?? "",
        assetOwner: a.partyA,
        proposedRecipient: a.proposedRecipient ?? "",
        reason: a.forcedTransferReason ?? "unknown",
        votingEnd: a.votingEnd ?? new Date(),
        minVoters: a.minVoters,
        approvalCount: a.approvalCount,
        rejectionCount: a.rejectionCount,
        totalVotes: a.approvalCount + a.rejectionCount,
        eligibleVoters: [] as string[], // TODO: populate from verifier list
      }));

      await db.insert(activeVotings).values(rows);
      log.info(`[voting-sync] Synced ${rows.length} active votings`);
    } catch (err) {
      log.error("[voting-sync] Error", { error: err instanceof Error ? err.message : String(err) });
    }
  }

  // Run immediately on start
  sync();

  // Then periodically
  const interval = setInterval(sync, config.votingSyncInterval);
  log.info(`[voting-sync] Scheduled every ${config.votingSyncInterval / 1000}s`);

  return { stop: () => clearInterval(interval), sync };
}

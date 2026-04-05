/**
 * Kazakhstan in-memory seed — populates mock repositories at app startup.
 * Called from app.ts when ONLY_MOCK=true.
 */
import type { IAssetRepository } from "../../domains/asset/repositories/asset.repository";
import type { InMemoryVaultRepository } from "../../domains/vault/repositories/vault.repository.mock";
import type { InMemoryCampaignRepository } from "../../domains/auction/repositories/campaign.repository.mock";
import type { InMemoryBuyoutRepository } from "../../domains/auction/repositories/buyout.repository.mock";
import type { IUserRepository } from "../../domains/identity/repositories/user.repository";
import type { IAgreementRepository } from "../../domains/agreement/repositories/agreement.repository";
import type { IAgreementVoteRepository } from "../../domains/agreement/repositories/agreement-vote.repository";
import type { INotaryRepository } from "../../domains/notary/repositories/notary.repository";
import type { ILegalTaskRepository } from "../../domains/notary/repositories/legal-task.repository";
import type { IAppraisalRepository } from "../../domains/appraisal/repositories/appraisal.repository";
import type { InMemoryMarketRepository } from "../../domains/market/repositories/market.repository.mock";
import { NotaryRoundType, AssetStatus } from "../../shared/types";
import {
  KZ_ALL_USERS,
  KZ_ASSETS,
  KZ_VAULTS,
  KZ_CAMPAIGNS,
  KZ_BUYOUTS,
  KZ_DEPOSITS,
  KZ_VOTES,
  KZ_AGREEMENTS,
  KZ_FORCED_TRANSFERS,
  KZ_TRANSFER_VOTES,
  KZ_MARKETS,
  KZ_SETTLEMENT_BATCHES,
  KZ_NOTARIES,
  KZ_APPRAISERS,
  KZ_LAWYERS,
} from "./kz-data";

const DAY = 86400000;

export async function seedKzInMemory(
  assetRepo: IAssetRepository,
  vaultRepo: InMemoryVaultRepository,
  campaignRepo: InMemoryCampaignRepository,
  buyoutRepo: InMemoryBuyoutRepository,
  userRepo: IUserRepository,
  agreementRepo: IAgreementRepository,
  voteRepo: IAgreementVoteRepository,
  notaryRepo: INotaryRepository,
  legalRepo: ILegalTaskRepository,
  appraisalRepo: IAppraisalRepository,
  marketRepo: InMemoryMarketRepository,
): Promise<void> {
  console.log("Seeding KZ in-memory data...");

  // ─── Users ─────────────────────────────────────────────────────────────────
  for (const u of KZ_ALL_USERS) {
    await userRepo.save({
      wallet: u.wallet,
      nameHash: u.nameHash,
      name: u.name,
      role: u.role,
      createdAt: new Date(),
    });
  }
  console.log(`  ${KZ_ALL_USERS.length} KZ users loaded`);

  // ─── Assets ────────────────────────────────────────────────────────────────
  for (const asset of KZ_ASSETS) {
    await assetRepo.save(asset);
  }
  console.log(`  ${KZ_ASSETS.length} KZ assets loaded`);

  // ─── Vaults ────────────────────────────────────────────────────────────────
  for (const vault of KZ_VAULTS) {
    vaultRepo.seed(vault);
  }
  console.log(`  ${KZ_VAULTS.length} KZ vaults loaded`);

  // ─── Campaigns ─────────────────────────────────────────────────────────────
  for (const campaign of KZ_CAMPAIGNS) {
    campaignRepo.seed(campaign);
  }
  console.log(`  ${KZ_CAMPAIGNS.length} KZ campaigns loaded`);

  // ─── Buyouts ───────────────────────────────────────────────────────────────
  for (const buyout of KZ_BUYOUTS) {
    buyoutRepo.seed(buyout);
  }
  console.log(`  ${KZ_BUYOUTS.length} KZ buyouts loaded`);

  // ─── Investor Deposits ─────────────────────────────────────────────────────
  for (const deposit of KZ_DEPOSITS) {
    campaignRepo.seedDeposit(deposit);
  }
  console.log(`  ${KZ_DEPOSITS.length} KZ investor deposits loaded`);

  // ─── Buyout Votes ──────────────────────────────────────────────────────────
  for (const vote of KZ_VOTES) {
    buyoutRepo.seedVote(vote);
  }
  console.log(`  ${KZ_VOTES.length} KZ buyout votes loaded`);

  // ─── Markets ───────────────────────────────────────────────────────────────
  for (const market of KZ_MARKETS) {
    marketRepo.seed(market);
  }
  for (const batch of KZ_SETTLEMENT_BATCHES) {
    marketRepo.seedBatch(batch);
  }
  console.log(`  ${KZ_MARKETS.length} KZ markets loaded (${KZ_SETTLEMENT_BATCHES.length} settlement batches)`);

  // ─── Agreements (Deals) ────────────────────────────────────────────────────
  for (const agreement of KZ_AGREEMENTS) {
    await agreementRepo.save(agreement);
  }
  console.log(`  ${KZ_AGREEMENTS.length} KZ agreements loaded`);

  // ─── Forced Transfers ──────────────────────────────────────────────────────
  for (const transfer of KZ_FORCED_TRANSFERS) {
    await agreementRepo.save(transfer);
  }
  console.log(`  ${KZ_FORCED_TRANSFERS.length} KZ forced transfers loaded`);

  // ─── Transfer Votes ────────────────────────────────────────────────────────
  for (const vote of KZ_TRANSFER_VOTES) {
    await voteRepo.save(vote);
  }
  console.log(`  ${KZ_TRANSFER_VOTES.length} KZ transfer votes loaded`);

  // ─── Notary Rounds (all PreCheck + PostCheck assets) ───────────────────────
  const notaryPreCheckAssets = KZ_ASSETS.filter((a) => a.status === AssetStatus.NotaryPreCheck);
  const notaryPostCheckAssets = KZ_ASSETS.filter((a) => a.status === AssetStatus.NotaryPostCheck);
  let notaryRoundCount = 0;

  for (const asset of notaryPreCheckAssets) {
    await notaryRepo.startRound(
      asset.assetId, NotaryRoundType.PreCheck,
      3, 5000, new Date(Date.now() + 14 * DAY),
    );
    // Varied vote progress
    const voteCount = 1 + (notaryRoundCount % 3); // 1, 2, or 3 votes
    for (let v = 0; v < voteCount && v < KZ_NOTARIES.length; v++) {
      await notaryRepo.castVote(asset.assetId, NotaryRoundType.PreCheck, KZ_NOTARIES[v].wallet, true, `0xdoc_pre_${asset.assetId.slice(0, 8)}_${v}`);
    }
    notaryRoundCount++;
  }

  for (const asset of notaryPostCheckAssets) {
    await notaryRepo.startRound(
      asset.assetId, NotaryRoundType.PostCheck,
      3, 5100, new Date(Date.now() + 14 * DAY),
    );
    const voteCount = 1 + (notaryRoundCount % 3);
    for (let v = 0; v < voteCount && v < KZ_NOTARIES.length; v++) {
      await notaryRepo.castVote(asset.assetId, NotaryRoundType.PostCheck, KZ_NOTARIES[v].wallet, true, `0xdoc_post_${asset.assetId.slice(0, 8)}_${v}`);
    }
    notaryRoundCount++;
  }
  console.log(`  ${notaryRoundCount} KZ notary rounds loaded`);

  // ─── Appraisal Rounds (all PendingEvaluation assets) ──────────────────────
  const pendingEvalAssets = KZ_ASSETS.filter((a) => a.status === AssetStatus.PendingEvaluation);
  let appraisalRoundCount = 0;
  for (const asset of pendingEvalAssets) {
    await appraisalRepo.startRound(
      asset.assetId, 3, new Date(Date.now() + 7 * DAY),
    );
    // 2-3 appraiser commitments per round
    const commitCount = 2 + (appraisalRoundCount % 2);
    for (let i = 0; i < commitCount && i < KZ_APPRAISERS.length; i++) {
      const commitHash = `0xcommit_${asset.assetId.slice(0, 8)}_${i}`;
      await appraisalRepo.commitAppraisal(asset.assetId, KZ_APPRAISERS[i].wallet, commitHash, 1_000_000);
    }
    appraisalRoundCount++;
  }
  console.log(`  ${appraisalRoundCount} KZ appraisal rounds loaded`);

  // ─── Legal Tasks (InLegalPool + LegalProcessing) ──────────────────────────
  const inLegalPoolAssets = KZ_ASSETS.filter((a) => a.status === AssetStatus.InLegalPool);
  const legalProcessingAssets = KZ_ASSETS.filter((a) => a.status === AssetStatus.LegalProcessing);
  let legalTaskCount = 0;

  // Available tasks (InLegalPool)
  for (const asset of inLegalPoolAssets) {
    await legalRepo.createTask(asset.assetId);
    legalTaskCount++;
  }

  // Claimed tasks (LegalProcessing) — create and claim
  for (let i = 0; i < legalProcessingAssets.length; i++) {
    const asset = legalProcessingAssets[i];
    await legalRepo.createTask(asset.assetId);
    try {
      await legalRepo.claimTask(asset.assetId, KZ_LAWYERS[i % KZ_LAWYERS.length].wallet);
    } catch {
      // claimTask may not exist on interface; skip if not available
    }
    legalTaskCount++;
  }
  console.log(`  ${legalTaskCount} KZ legal tasks loaded`);

  console.log("KZ in-memory data seeded successfully\n");
}

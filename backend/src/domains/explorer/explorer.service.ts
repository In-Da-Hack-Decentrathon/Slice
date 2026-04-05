import type { IUserRepository } from "../identity/repositories/user.repository";
import type { IAssetRepository } from "../asset/repositories/asset.repository";
import type { IAgreementRepository } from "../agreement/repositories/agreement.repository";
import type { IAgreementVoteRepository } from "../agreement/repositories/agreement-vote.repository";
import type { IVaultRepository } from "../vault/repositories/vault.repository";
import type { ICampaignRepository } from "../auction/repositories/campaign.repository";
import type { IBuyoutRepository } from "../auction/repositories/buyout.repository";
import type { IMarketRepository } from "../market/repositories/market.repository";
import type { INotaryRepository } from "../notary/repositories/notary.repository";
import type { ILegalTaskRepository } from "../notary/repositories/legal-task.repository";
import type { IAppraisalRepository } from "../appraisal/repositories/appraisal.repository";
import type { IdentityService } from "../identity/services/identity.service";
import { NotaryRoundType } from "../../shared/types";
import { log } from "../../shared/logger";

/** Spread any typed object into Record<string, any> without `as any`. */
function toData(obj: object): Record<string, unknown> {
  return { ...obj };
}

export type NodeType =
  | "user" | "asset" | "agreement" | "vote" | "vault" | "campaign"
  | "buyout" | "market" | "notary_round" | "legal_task" | "appraisal"
  | "kyc" | "reputation" | "verification" | "settlement_batch"
  | "buyout_vote" | "investor_deposit" | "appraisal_commit";

export interface ExplorerNode {
  type: NodeType;
  id: string;
  data: Record<string, any>;
  related: ExplorerNode[];
}

export interface ExplorerResult {
  data: ExplorerNode | null;
  searchType: string;
}

export class ExplorerService {
  constructor(
    private userRepo: IUserRepository,
    private assetRepo: IAssetRepository,
    private agreementRepo: IAgreementRepository,
    private voteRepo: IAgreementVoteRepository,
    private vaultRepo: IVaultRepository,
    private campaignRepo: ICampaignRepository,
    private buyoutRepo: IBuyoutRepository,
    private marketRepo: IMarketRepository,
    private notaryRepo: INotaryRepository,
    private legalRepo: ILegalTaskRepository,
    private appraisalRepo: IAppraisalRepository,
    private identityService: IdentityService,
  ) {}

  async search(query: string, maxDepth: number): Promise<ExplorerResult> {
    const q = query.trim();
    if (!q) return { data: null, searchType: "unknown" };

    const depth = Math.min(Math.max(maxDepth, 1), 100);
    const visited = new Set<string>();

    // Try to identify what the hash is (parallel)
    const [user, asset, agreement, market] = await Promise.all([
      this.userRepo.findByWallet(q).catch((e) => { log.warn("[explorer] query failed", { error: e?.message }); return null; }),
      this.assetRepo.findById(q).catch((e) => { log.warn("[explorer] query failed", { error: e?.message }); return null; }),
      this.agreementRepo.findById(q).catch((e) => { log.warn("[explorer] query failed", { error: e?.message }); return null; }),
      this.marketRepo.getMarketConfig(q).catch((e) => { log.warn("[explorer] query failed", { error: e?.message }); return null; }),
    ]);

    if (user) {
      const node = await this.expandUser(user.wallet, depth, visited);
      return { data: node, searchType: "user" };
    }
    if (asset) {
      const node = await this.expandAsset(asset.assetId, depth, visited);
      return { data: node, searchType: "asset" };
    }
    if (agreement) {
      const node = await this.expandAgreement(agreement.agreementId, depth, visited);
      return { data: node, searchType: "agreement" };
    }
    if (market) {
      const node = await this.expandMarket(market.fractionMint, depth, visited);
      return { data: node, searchType: "market" };
    }

    return { data: null, searchType: "unknown" };
  }

  // ─── Expand functions ──────────────────────────────────────────────────────

  private async expandUser(wallet: string, depth: number, visited: Set<string>): Promise<ExplorerNode> {
    const key = `user:${wallet}`;
    if (visited.has(key)) return { type: "user", id: wallet, data: { wallet, _ref: true }, related: [] };
    visited.add(key);

    const user = await this.userRepo.findByWallet(wallet);
    if (!user) return { type: "user", id: wallet, data: { wallet, _notFound: true }, related: [] };

    const node: ExplorerNode = { type: "user", id: wallet, data: toData(user), related: [] };
    if (depth <= 1) return node;

    const [assets, agreements, kycList, reputation] = await Promise.all([
      this.assetRepo.findByOwner(wallet).catch((e) => { log.warn("[explorer] query failed", { error: e?.message }); return []; }),
      this.agreementRepo.findByParty(wallet).catch((e) => { log.warn("[explorer] query failed", { error: e?.message }); return []; }),
      this.identityService.getKycStatus(wallet).catch((e) => { log.warn("[explorer] query failed", { error: e?.message }); return []; }),
      this.identityService.getReputation(wallet).catch((e) => { log.warn("[explorer] query failed", { error: e?.message }); return null; }),
    ]);

    // KYC — leaf nodes
    for (const kyc of kycList) {
      node.related.push({ type: "kyc", id: `${wallet}:${kyc.provider}`, data: toData(kyc), related: [] });
    }

    // Reputation — leaf
    if (reputation) {
      node.related.push({ type: "reputation", id: wallet, data: toData(reputation), related: [] });
    }

    // Assets — recurse
    for (const a of assets) {
      node.related.push(await this.expandAsset(a.assetId, depth - 1, visited));
    }

    // Agreements — recurse
    for (const ag of agreements) {
      node.related.push(await this.expandAgreement(ag.agreementId, depth - 1, visited));
    }

    return node;
  }

  private async expandAsset(assetId: string, depth: number, visited: Set<string>): Promise<ExplorerNode> {
    const key = `asset:${assetId}`;
    if (visited.has(key)) return { type: "asset", id: assetId, data: { assetId, _ref: true }, related: [] };
    visited.add(key);

    const asset = await this.assetRepo.findById(assetId);
    if (!asset) return { type: "asset", id: assetId, data: { assetId, _notFound: true }, related: [] };

    const node: ExplorerNode = { type: "asset", id: assetId, data: toData(asset), related: [] };
    if (depth <= 1) return node;

    const [
      verifications, vault, campaign, notaryPre, notaryPost,
      appraisal, legalTask, agreements,
    ] = await Promise.all([
      this.assetRepo.getVerifications(assetId).catch((e) => { log.warn("[explorer] query failed", { error: e?.message }); return []; }),
      this.vaultRepo.findByAssetId(assetId).catch((e) => { log.warn("[explorer] query failed", { error: e?.message }); return null; }),
      this.campaignRepo.getCampaign(assetId).catch((e) => { log.warn("[explorer] query failed", { error: e?.message }); return null; }),
      this.notaryRepo.getRound(assetId, NotaryRoundType.PreCheck).catch((e) => { log.warn("[explorer] query failed", { error: e?.message }); return null; }),
      this.notaryRepo.getRound(assetId, NotaryRoundType.PostCheck).catch((e) => { log.warn("[explorer] query failed", { error: e?.message }); return null; }),
      this.appraisalRepo.getRound(assetId).catch((e) => { log.warn("[explorer] query failed", { error: e?.message }); return null; }),
      this.legalRepo.getTask(assetId).catch((e) => { log.warn("[explorer] query failed", { error: e?.message }); return null; }),
      this.agreementRepo.findAll({ assetId }).catch((e) => { log.warn("[explorer] query failed", { error: e?.message }); return { agreements: [] }; }),
    ]);

    // Owner — recurse
    node.related.push(await this.expandUser(asset.currentOwner, depth - 1, visited));

    // Verifications — leaf
    for (const v of verifications) {
      node.related.push({ type: "verification", id: `${assetId}:${v.verifierWallet}`, data: toData(v), related: [] });
    }

    // Vault — expand
    if (vault) {
      const vaultNode: ExplorerNode = { type: "vault", id: assetId, data: toData(vault), related: [] };
      // Market for this vault's fraction mint
      if (vault.fractionMint && depth > 2) {
        const market = await this.marketRepo.getMarketConfig(vault.fractionMint).catch((e) => { log.warn("[explorer] query failed", { error: e?.message }); return null; });
        if (market) {
          vaultNode.related.push({ type: "market", id: vault.fractionMint, data: toData(market), related: [] });
          visited.add(`market:${vault.fractionMint}`);
        }
      }
      node.related.push(vaultNode);
    }

    // Campaign — expand with investors
    if (campaign) {
      const campNode: ExplorerNode = { type: "campaign", id: assetId, data: toData(campaign), related: [] };
      if (depth > 2) {
        const investors = await this.campaignRepo.listInvestors(assetId).catch((e) => { log.warn("[explorer] query failed", { error: e?.message }); return []; });
        for (const inv of investors) {
          campNode.related.push({ type: "investor_deposit", id: `${assetId}:${inv.investor}`, data: toData(inv), related: [] });
        }
      }
      node.related.push(campNode);
    }

    // Buyouts
    const { buyouts } = await this.buyoutRepo.findAll({ assetId }).catch((e) => { log.warn("[explorer] query failed", { error: e?.message }); return { buyouts: [] }; });
    for (const b of buyouts) {
      const bNode: ExplorerNode = { type: "buyout", id: `${assetId}:${b.buyoutId}`, data: toData(b), related: [] };
      if (depth > 2) {
        const bVotes = await this.buyoutRepo.listVotes(assetId, b.buyoutId).catch((e) => { log.warn("[explorer] query failed", { error: e?.message }); return []; });
        for (const bv of bVotes) {
          bNode.related.push({ type: "buyout_vote", id: `${assetId}:${b.buyoutId}:${bv.voter}`, data: toData(bv), related: [] });
        }
      }
      node.related.push(bNode);
    }

    // Notary rounds — leaf
    if (notaryPre) node.related.push({ type: "notary_round", id: `${assetId}:pre`, data: toData(notaryPre), related: [] });
    if (notaryPost) node.related.push({ type: "notary_round", id: `${assetId}:post`, data: toData(notaryPost), related: [] });

    // Appraisal — expand with commits
    if (appraisal) {
      const apNode: ExplorerNode = { type: "appraisal", id: assetId, data: toData(appraisal), related: [] };
      if (depth > 2) {
        const commits = await this.appraisalRepo.getCommitsForRound(assetId).catch((e) => { log.warn("[explorer] query failed", { error: e?.message }); return []; });
        for (const c of commits) {
          apNode.related.push({ type: "appraisal_commit", id: `${assetId}:${c.appraiser}`, data: toData(c), related: [] });
        }
      }
      node.related.push(apNode);
    }

    // Legal task — expand with lawyer
    if (legalTask) {
      const ltNode: ExplorerNode = { type: "legal_task", id: assetId, data: toData(legalTask), related: [] };
      if (legalTask.lawyer && depth > 2) {
        ltNode.related.push(await this.expandUser(legalTask.lawyer, depth - 2, visited));
      }
      node.related.push(ltNode);
    }

    // Agreements involving this asset — recurse
    for (const ag of agreements.agreements) {
      node.related.push(await this.expandAgreement(ag.agreementId, depth - 1, visited));
    }

    return node;
  }

  private async expandAgreement(agreementId: string, depth: number, visited: Set<string>): Promise<ExplorerNode> {
    const key = `agreement:${agreementId}`;
    if (visited.has(key)) return { type: "agreement", id: agreementId, data: { agreementId, _ref: true }, related: [] };
    visited.add(key);

    const agreement = await this.agreementRepo.findById(agreementId);
    if (!agreement) return { type: "agreement", id: agreementId, data: { agreementId, _notFound: true }, related: [] };

    const node: ExplorerNode = { type: "agreement", id: agreementId, data: this.serializeAgreement(agreement), related: [] };
    if (depth <= 1) return node;

    // Parties — recurse
    node.related.push(await this.expandUser(agreement.partyA, depth - 1, visited));
    if (agreement.partyB) {
      node.related.push(await this.expandUser(agreement.partyB, depth - 1, visited));
    }

    // Assets — recurse
    if (agreement.assetA) node.related.push(await this.expandAsset(agreement.assetA, depth - 1, visited));
    if (agreement.assetB) node.related.push(await this.expandAsset(agreement.assetB, depth - 1, visited));

    // Votes — leaf
    const votes = await this.voteRepo.findByAgreement(agreementId).catch((e) => { log.warn("[explorer] query failed", { error: e?.message }); return []; });
    for (const v of votes) {
      node.related.push({ type: "vote", id: `${agreementId}:${v.voter}`, data: toData(v), related: [] });
    }

    // Children (addenda) — recurse
    const children = await this.agreementRepo.findByParent(agreementId).catch((e) => { log.warn("[explorer] query failed", { error: e?.message }); return []; });
    for (const child of children) {
      node.related.push(await this.expandAgreement(child.agreementId, depth - 1, visited));
    }

    // Parent — recurse
    if (agreement.parentAgreementId) {
      node.related.push(await this.expandAgreement(agreement.parentAgreementId, depth - 1, visited));
    }

    return node;
  }

  private async expandMarket(fractionMint: string, depth: number, visited: Set<string>): Promise<ExplorerNode> {
    const key = `market:${fractionMint}`;
    if (visited.has(key)) return { type: "market", id: fractionMint, data: { fractionMint, _ref: true }, related: [] };
    visited.add(key);

    const market = await this.marketRepo.getMarketConfig(fractionMint);
    if (!market) return { type: "market", id: fractionMint, data: { fractionMint, _notFound: true }, related: [] };

    const node: ExplorerNode = { type: "market", id: fractionMint, data: toData(market), related: [] };
    if (depth <= 1) return node;

    // Asset behind this market
    node.related.push(await this.expandAsset(market.assetId, depth - 1, visited));

    return node;
  }

  // BigInt → string for JSON serialization
  private serializeAgreement(ag: any): Record<string, any> {
    return {
      ...ag,
      paymentA: ag.paymentA ? { amount: String(ag.paymentA.amount), mint: ag.paymentA.mint } : ag.paymentA,
      paymentB: ag.paymentB ? { amount: String(ag.paymentB.amount), mint: ag.paymentB.mint } : ag.paymentB,
    };
  }
}

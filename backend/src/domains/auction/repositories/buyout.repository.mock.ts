import type { IBuyoutRepository } from "./buyout.repository";
import type { BuyoutAuction } from "../entities/buyout-auction";
import type { BuyoutVote } from "../entities/buyout-vote";
import { BuyoutStatus } from "../../../shared/types";
import { type PaginationParams, sortByDate, paginate } from "../../../shared/pagination";

export class InMemoryBuyoutRepository implements IBuyoutRepository {
  private buyouts = new Map<string, BuyoutAuction>();
  private votes = new Map<string, BuyoutVote>();

  async getBuyout(assetId: string, buyoutId: string): Promise<BuyoutAuction | null> {
    return this.buyouts.get(`${assetId}:${buyoutId}`) ?? null;
  }

  async findAll(
    filter?: { status?: BuyoutStatus; assetId?: string },
    pagination?: PaginationParams,
  ): Promise<{ buyouts: BuyoutAuction[]; total: number }> {
    let buyouts = Array.from(this.buyouts.values());
    if (filter?.status) {
      buyouts = buyouts.filter((b) => b.status === filter.status);
    }
    if (filter?.assetId) {
      buyouts = buyouts.filter((b) => b.assetId === filter.assetId);
    }
    const sorted = sortByDate(buyouts, "voteDeadline", pagination?.sortOrder ?? "desc");
    if (!pagination) return { buyouts: sorted, total: sorted.length };
    const result = paginate(sorted, pagination);
    return { buyouts: result.items, total: result.total };
  }

  async getVote(assetId: string, buyoutId: string, voter: string): Promise<BuyoutVote | null> {
    return this.votes.get(`${assetId}:${buyoutId}:${voter}`) ?? null;
  }

  async listVotes(assetId: string, buyoutId: string): Promise<BuyoutVote[]> {
    const prefix = `${assetId}:${buyoutId}:`;
    return Array.from(this.votes.entries())
      .filter(([key]) => key.startsWith(prefix))
      .map(([, v]) => v);
  }

  /** Directly insert a pre-built vote (for seeding). */
  seedVote(vote: BuyoutVote): void {
    this.votes.set(`${vote.assetId}:${vote.buyoutId}:${vote.voter}`, { ...vote });
  }

  /** Directly insert a pre-built buyout (for seeding). */
  seed(buyout: BuyoutAuction): void {
    this.buyouts.set(`${buyout.assetId}:${buyout.buyoutId}`, { ...buyout });
  }

  async proposeBuyout(
    assetId: string,
    buyoutId: string,
    offerPerToken: number,
    voteDeadline: Date,
    quorumBps: number,
    _paymentMint: string,
  ): Promise<BuyoutAuction> {
    const buyout: BuyoutAuction = {
      assetId,
      buyoutId,
      proposer: "",
      offerPerToken,
      voteDeadline,
      quorumBps,
      acceptWeighted: 0,
      rejectWeighted: 0,
      status: BuyoutStatus.Proposed,
    };
    this.buyouts.set(`${assetId}:${buyoutId}`, buyout);
    return buyout;
  }

  async voteBuyout(assetId: string, buyoutId: string, voter: string, approve: boolean): Promise<void> {
    const key = `${assetId}:${buyoutId}`;
    const buyout = this.buyouts.get(key);
    if (!buyout) throw new Error(`Buyout not found: ${key}`);

    const weight = 1;
    const voteKey = `${key}:${voter}`;
    this.votes.set(voteKey, {
      assetId,
      buyoutId,
      voter,
      approve,
      weight,
    });

    if (approve) {
      buyout.acceptWeighted += weight;
    } else {
      buyout.rejectWeighted += weight;
    }
  }

  async finalizeBuyout(assetId: string, buyoutId: string): Promise<void> {
    const key = `${assetId}:${buyoutId}`;
    const buyout = this.buyouts.get(key);
    if (!buyout) throw new Error(`Buyout not found: ${key}`);

    const totalVotes = buyout.acceptWeighted + buyout.rejectWeighted;
    const quorumThreshold = buyout.quorumBps / 10000;

    if (totalVotes > 0 && buyout.acceptWeighted / totalVotes >= quorumThreshold) {
      buyout.status = BuyoutStatus.Accepted;
    } else {
      buyout.status = BuyoutStatus.Rejected;
    }
  }
}

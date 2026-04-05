import { describe, test, expect, beforeEach } from "bun:test";
import { Elysia } from "elysia";
import { transferRoutes } from "./transfer.routes";
import { AgreementService } from "../services/agreement.service";
import { InMemoryAgreementRepository } from "../repositories/agreement.repository.mock";
import { InMemoryAgreementVoteRepository } from "../repositories/agreement-vote.repository.mock";
import { InMemoryAssetRepository } from "../../asset/repositories/asset.repository.mock";
import { AssetStatus, ForcedTransferReason, PublicationStatus } from "../../../shared/types";
import type { Asset } from "../../asset/entities/asset";

function makeVerifiedAsset(assetId: string, owner: string): Asset {
  return {
    definitionId: assetId,
    assetId,
    description: "Test",
    currentOwner: owner,
    originalOwner: owner,
    status: AssetStatus.Verified,
    publicationStatus: PublicationStatus.Published,
    verificationCount: 2,
    verificationThreshold: 2,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

function createApp() {
  const agreementRepo = new InMemoryAgreementRepository();
  const assetRepo = new InMemoryAssetRepository();
  const voteRepo = new InMemoryAgreementVoteRepository();
  const service = new AgreementService(agreementRepo, assetRepo, voteRepo);
  return { app: new Elysia().use(transferRoutes(service)), assetRepo };
}

function post(app: any, path: string, body: any) {
  return app.handle(new Request(`http://localhost${path}`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }));
}

describe("Transfer routes", () => {
  let app: any;
  let assetRepo: InMemoryAssetRepository;

  beforeEach(async () => {
    const setup = createApp();
    app = setup.app;
    assetRepo = setup.assetRepo;
    await assetRepo.save(makeVerifiedAsset("a1", "owner"));
  });

  test("POST /initiate → starts forced transfer", async () => {
    const res = await post(app, "/api/v1/transfers/initiate", {
      agreementId: "ft1", assetId: "a1", proposedRecipient: "recipient",
      reason: ForcedTransferReason.CourtOrder, minVoters: 3, votingDurationDays: 30,
    });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.status).toBe("voting_in_progress");
    expect(json.data.forcedTransferReason).toBe("court_order");
  });

  test("POST /:id/vote → casts vote", async () => {
    await post(app, "/api/v1/transfers/initiate", {
      agreementId: "ft1", assetId: "a1", proposedRecipient: "r",
      reason: ForcedTransferReason.CourtOrder, minVoters: 1, votingDurationDays: 30,
    });
    const res = await post(app, "/api/v1/transfers/ft1/vote", {
      voterWallet: "v1", approve: true,
    });
    expect(res.status).toBe(200);
    expect((await res.json()).data.approve).toBe(true);
  });

  test("POST /:id/veto → owner vetoes Incapacitation", async () => {
    await post(app, "/api/v1/transfers/initiate", {
      agreementId: "ft1", assetId: "a1", proposedRecipient: "r",
      reason: ForcedTransferReason.Incapacitation, minVoters: 3, votingDurationDays: 30,
    });
    const res = await post(app, "/api/v1/transfers/ft1/veto", { ownerWallet: "owner" });
    expect(res.status).toBe(200);
    expect((await res.json()).data.status).toBe("vetoed");
  });

  test("POST /:id/veto → cannot veto CourtOrder", async () => {
    await post(app, "/api/v1/transfers/initiate", {
      agreementId: "ft1", assetId: "a1", proposedRecipient: "r",
      reason: ForcedTransferReason.CourtOrder, minVoters: 3, votingDurationDays: 30,
    });
    const res = await post(app, "/api/v1/transfers/ft1/veto", { ownerWallet: "owner" });
    expect(res.status).toBe(400);
  });

  test("POST /:id/resolve → resolves voting", async () => {
    await post(app, "/api/v1/transfers/initiate", {
      agreementId: "ft1", assetId: "a1", proposedRecipient: "recipient",
      reason: ForcedTransferReason.CourtOrder, minVoters: 2, votingDurationDays: 30,
    });
    await post(app, "/api/v1/transfers/ft1/vote", { voterWallet: "v1", approve: true });
    await post(app, "/api/v1/transfers/ft1/vote", { voterWallet: "v2", approve: true });

    const res = await post(app, "/api/v1/transfers/ft1/resolve", {});
    expect(res.status).toBe(200);
    expect((await res.json()).data.status).toBe("executed");
  });

  test("GET /:id/votes → lists votes", async () => {
    await post(app, "/api/v1/transfers/initiate", {
      agreementId: "ft1", assetId: "a1", proposedRecipient: "r",
      reason: ForcedTransferReason.CourtOrder, minVoters: 1, votingDurationDays: 30,
    });
    await post(app, "/api/v1/transfers/ft1/vote", { voterWallet: "v1", approve: true });
    await post(app, "/api/v1/transfers/ft1/vote", { voterWallet: "v2", approve: false });

    const res = await app.handle(new Request("http://localhost/api/v1/transfers/ft1/votes"));
    expect(res.status).toBe(200);
    expect((await res.json()).data).toHaveLength(2);
  });
});

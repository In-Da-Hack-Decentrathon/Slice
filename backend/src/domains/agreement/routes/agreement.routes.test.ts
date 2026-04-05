import { describe, test, expect, beforeEach } from "bun:test";
import { Elysia } from "elysia";
import { agreementRoutes } from "./agreement.routes";
import { AgreementService } from "../services/agreement.service";
import { InMemoryAgreementRepository } from "../repositories/agreement.repository.mock";
import { InMemoryAgreementVoteRepository } from "../repositories/agreement-vote.repository.mock";
import { InMemoryAssetRepository } from "../../asset/repositories/asset.repository.mock";
import { AssetStatus, AgreementType, AgreementStatus, AddendumType, PublicationStatus } from "../../../shared/types";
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
  return { app: new Elysia().use(agreementRoutes(service)), assetRepo, agreementRepo };
}

function post(app: any, path: string, body: any) {
  return app.handle(new Request(`http://localhost${path}`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }));
}

describe("Agreement routes", () => {
  let app: any;
  let assetRepo: InMemoryAssetRepository;
  let agreementRepo: InMemoryAgreementRepository;

  beforeEach(async () => {
    const setup = createApp();
    app = setup.app;
    assetRepo = setup.assetRepo;
    agreementRepo = setup.agreementRepo;
    await assetRepo.save(makeVerifiedAsset("asset1", "partyA"));
  });

  test("POST /create → creates deal", async () => {
    const res = await post(app, "/api/v1/deals/create", {
      agreementId: "deal1", agreementType: AgreementType.Sale,
      partyA: "partyA", partyB: "partyB", assetA: "asset1",
      paymentB: { amount: "1000", mint: null },
      expirationTime: new Date(Date.now() + 86400000).toISOString(),
    });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.status).toBe("proposed");
  });

  test("POST /:id/accept → accepts", async () => {
    await post(app, "/api/v1/deals/create", {
      agreementId: "d1", agreementType: AgreementType.DirectTransfer,
      partyA: "partyA", partyB: "partyB", assetA: "asset1",
      expirationTime: new Date(Date.now() + 86400000).toISOString(),
    });
    const res = await post(app, "/api/v1/deals/d1/accept", { wallet: "partyB" });
    expect(res.status).toBe(200);
    expect((await res.json()).data.status).toBe("accepted_and_locked");
  });

  test("POST /:id/addendum → creates modification", async () => {
    await post(app, "/api/v1/deals/create", {
      agreementId: "root", agreementType: AgreementType.Sale,
      partyA: "partyA", partyB: "partyB", assetA: "asset1",
      paymentB: { amount: "100", mint: null },
      expirationTime: new Date(Date.now() + 86400000).toISOString(),
    });
    await post(app, "/api/v1/deals/root/accept", { wallet: "partyB" });
    await agreementRepo.updateStatus("root", AgreementStatus.Executed);

    const res = await post(app, "/api/v1/deals/root/addendum", {
      addendumId: "add1", addendumType: AddendumType.Modification,
      paymentB: { amount: "150", mint: null },
    });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.parentAgreementId).toBe("root");
    expect(json.data.paymentB.amount).toBe("150");
  });

  test("GET /:id/children → lists addenda", async () => {
    await post(app, "/api/v1/deals/create", {
      agreementId: "root", agreementType: AgreementType.Sale,
      partyA: "partyA", partyB: "partyB", assetA: "asset1",
      paymentB: { amount: "100", mint: null },
      expirationTime: new Date(Date.now() + 86400000).toISOString(),
    });
    await post(app, "/api/v1/deals/root/accept", { wallet: "partyB" });
    await agreementRepo.updateStatus("root", AgreementStatus.Executed);
    await post(app, "/api/v1/deals/root/addendum", {
      addendumId: "add1", addendumType: AddendumType.Modification,
    });

    const res = await app.handle(new Request("http://localhost/api/v1/deals/root/children"));
    expect(res.status).toBe(200);
    expect((await res.json()).data).toHaveLength(1);
  });

  test("GET /:id → 404 for unknown", async () => {
    const res = await app.handle(new Request("http://localhost/api/v1/deals/unknown"));
    expect(res.status).toBe(404);
  });
});

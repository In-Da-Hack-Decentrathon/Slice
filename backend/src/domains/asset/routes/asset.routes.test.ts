import { describe, test, expect, beforeEach } from "bun:test";
import { Elysia } from "elysia";
import { assetRoutes } from "./asset.routes";
import { AssetService } from "../services/asset.service";
import { InMemoryAssetRepository } from "../repositories/asset.repository.mock";
import { InMemoryVerificationRequestRepository } from "../repositories/verification-request.repository.mock";

function createApp() {
  const assetRepo = new InMemoryAssetRepository();
  const vrRepo = new InMemoryVerificationRequestRepository();
  const service = new AssetService(assetRepo, vrRepo);
  return new Elysia().use(assetRoutes(service));
}

function post(app: any, path: string, body: any) {
  return app.handle(
    new Request(`http://localhost${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
}

describe("Asset routes", () => {
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    app = createApp();
  });

  test("POST /create → creates asset with verifiers", async () => {
    const res = await post(app, "/api/v1/assets/create", {
      assetId: "a1",
      description: "Test asset",
      ownerWallet: "owner1",
      verificationThreshold: 2,
      verifierWallets: ["v1", "v2"],
    });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.asset.assetId).toBe("a1");
    expect(json.data.asset.definitionId).toBeDefined();
    expect(json.data.verificationRequests).toHaveLength(2);
  });

  test("POST /create without assetId → UUID stable id", async () => {
    const res = await post(app, "/api/v1/assets/create", {
      description: "X",
      ownerWallet: "o1",
      verificationThreshold: 1,
      verifierWallets: ["v1"],
    });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.asset.assetId).toBe(json.data.asset.definitionId);
  });

  test("POST /create with invalid body → 422 field errors", async () => {
    const res = await post(app, "/api/v1/assets/create", {
      assetId: "x",
      description: "   ",
      ownerWallet: "",
      verificationThreshold: 0,
      verifierWallets: [],
    });
    expect(res.status).toBe(422);
    const json = await res.json();
    expect(json.fields).toBeDefined();
    expect(json.fields.description).toBeDefined();
  });

  test("GET /api/v1/assets → lists assets", async () => {
    await post(app, "/api/v1/assets/create", {
      assetId: "list1",
      description: "L",
      ownerWallet: "o1",
      verificationThreshold: 1,
      verifierWallets: ["v1"],
    });
    const res = await app.handle(new Request("http://localhost/api/v1/assets"));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.length).toBeGreaterThanOrEqual(1);
    expect(json.pagination).toBeDefined();
    expect(json.pagination.total).toBeGreaterThanOrEqual(1);
  });

  test("POST /:id/publish → published", async () => {
    await post(app, "/api/v1/assets/create", {
      assetId: "d1",
      description: "D",
      ownerWallet: "o1",
      verificationThreshold: 1,
      verifierWallets: ["v1"],
      publicationStatus: "draft",
    });
    const res = await post(app, "/api/v1/assets/d1/publish", {});
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.publicationStatus).toBe("published");
  });

  test("GET /pending → returns pending assets", async () => {
    await post(app, "/api/v1/assets/create", {
      assetId: "a1",
      description: "Test",
      ownerWallet: "o1",
      verificationThreshold: 1,
      verifierWallets: ["v1"],
    });
    const res = await app.handle(new Request("http://localhost/api/v1/assets/pending"));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data).toHaveLength(1);
  });

  test("GET /my-reviews → returns verifier's assigned reviews", async () => {
    await post(app, "/api/v1/assets/create", {
      assetId: "a1",
      description: "Test",
      ownerWallet: "o1",
      verificationThreshold: 1,
      verifierWallets: ["v1"],
    });
    const res = await app.handle(
      new Request("http://localhost/api/v1/assets/my-reviews?wallet=v1"),
    );
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data).toHaveLength(1);
  });

  test("GET /:id → returns asset", async () => {
    await post(app, "/api/v1/assets/create", {
      assetId: "a1",
      description: "Test",
      ownerWallet: "o1",
      verificationThreshold: 1,
      verifierWallets: ["v1"],
    });
    const res = await app.handle(new Request("http://localhost/api/v1/assets/a1"));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.assetId).toBe("a1");
  });

  test("GET /:id → 404 for unknown", async () => {
    const res = await app.handle(new Request("http://localhost/api/v1/assets/unknown"));
    expect(res.status).toBe(404);
  });

  test("POST /:id/review → approves request", async () => {
    const createRes = await post(app, "/api/v1/assets/create", {
      assetId: "a1",
      description: "Test",
      ownerWallet: "o1",
      verificationThreshold: 1,
      verifierWallets: ["v1"],
    });
    const { verificationRequests } = (await createRes.json()).data;
    const requestId = verificationRequests[0].id;

    const res = await post(app, `/api/v1/assets/${requestId}/review`, {
      action: "approve",
      notes: "Looks good",
    });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.status).toBe("approved");
  });

  test("POST /verify → records verification", async () => {
    await post(app, "/api/v1/assets/create", {
      assetId: "a1",
      description: "Test",
      ownerWallet: "o1",
      verificationThreshold: 1,
      verifierWallets: ["v1"],
    });

    const res = await post(app, "/api/v1/assets/verify", {
      assetId: "a1",
      verifierWallet: "v1",
      verifierNameHash: "0xhash_v1",
      publicKeyUsed: "pk1",
      signature: "sig1",
    });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.asset.status).toBe("verified");
  });
});

import { describe, test, expect, beforeEach } from "bun:test";
import { Elysia } from "elysia";
import { identityRoutes } from "./identity.routes";
import { IdentityService } from "../services/identity.service";
import { InMemoryUserRepository } from "../repositories/user.repository.mock";
import { InMemoryPublicKeyRepository } from "../repositories/public-key.repository.mock";
import { InMemoryKycAttestationRepository } from "../repositories/kyc-attestation.repository.mock";
import { InMemoryReputationRepository } from "../repositories/reputation.repository.mock";
import { InMemoryAccountWalletRepository } from "../../auth/repositories/account-wallet.repository.mock";
import { KycProvider } from "../../../shared/types";

function createApp() {
  const userRepo = new InMemoryUserRepository();
  const keyRepo = new InMemoryPublicKeyRepository();
  const kycRepo = new InMemoryKycAttestationRepository();
  const reputationRepo = new InMemoryReputationRepository();
  const walletRepo = new InMemoryAccountWalletRepository();
  const service = new IdentityService(userRepo, keyRepo, kycRepo, reputationRepo, walletRepo);
  return new Elysia().use(identityRoutes(service));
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

describe("Identity routes", () => {
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    app = createApp();
  });

  test("POST /users/register creates user with nameHash", async () => {
    const res = await post(app, "/api/v1/users/register", {
      wallet: "w1",
      nameHash: "0xabc123",
    });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.wallet).toBe("w1");
    expect(json.data.nameHash).toBe("0xabc123");
  });

  test("POST /users/register returns 409 on duplicate", async () => {
    await post(app, "/api/v1/users/register", { wallet: "w1", nameHash: "0x1" });
    const res = await post(app, "/api/v1/users/register", { wallet: "w1", nameHash: "0x2" });
    expect(res.status).toBe(409);
  });

  test("GET /users/:wallet returns user", async () => {
    await post(app, "/api/v1/users/register", { wallet: "w1", nameHash: "0xabc" });
    const res = await app.handle(new Request("http://localhost/api/v1/users/w1"));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.nameHash).toBe("0xabc");
  });

  test("GET /users/:wallet returns 404 for unknown", async () => {
    const res = await app.handle(new Request("http://localhost/api/v1/users/unknown"));
    expect(res.status).toBe(404);
  });

  test("POST /users/grant-verifier promotes user", async () => {
    await post(app, "/api/v1/users/register", { wallet: "w1", nameHash: "0x1" });
    const res = await post(app, "/api/v1/users/grant-verifier", { wallet: "w1" });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.role).toBe("verifier");
  });

  test("POST /keys/add with new fields", async () => {
    await post(app, "/api/v1/users/register", { wallet: "w1", nameHash: "0xabc" });
    await post(app, "/api/v1/keys/add", {
      ownerWallet: "w1",
      publicKeyHash: "kh1",
      rightGrantedBy: "oracle1",
      publicKey: "pk_hex_1",
    });
    const res = await app.handle(new Request("http://localhost/api/v1/keys/kh1/owner"));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.ownerNameHash).toBe("0xabc");
    expect(json.data.rightGrantedBy).toBe("oracle1");
    expect(json.data.publicKey).toBe("pk_hex_1");
  });

  test("POST /kyc/attest creates attestation", async () => {
    await post(app, "/api/v1/users/register", { wallet: "w1", nameHash: "0x1" });
    const res = await post(app, "/api/v1/kyc/attest", {
      wallet: "w1",
      provider: KycProvider.Mock,
      statusHash: "0xstatus",
      expiresAt: new Date(Date.now() + 86400000).toISOString(),
    });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.provider).toBe(KycProvider.Mock);
    expect(json.data.isValid).toBe(true);
  });

  test("GET /kyc/:wallet returns attestations", async () => {
    await post(app, "/api/v1/users/register", { wallet: "w1", nameHash: "0x1" });
    await post(app, "/api/v1/kyc/attest", {
      wallet: "w1",
      provider: KycProvider.Mock,
      statusHash: "0x1",
      expiresAt: new Date(Date.now() + 86400000).toISOString(),
    });
    const res = await app.handle(new Request("http://localhost/api/v1/kyc/w1"));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data).toHaveLength(1);
  });

  test("GET /kyc/:wallet/valid returns validity", async () => {
    await post(app, "/api/v1/users/register", { wallet: "w1", nameHash: "0x1" });
    await post(app, "/api/v1/kyc/attest", {
      wallet: "w1",
      provider: KycProvider.Mock,
      statusHash: "0x1",
      expiresAt: new Date(Date.now() + 86400000).toISOString(),
    });
    const res = await app.handle(new Request("http://localhost/api/v1/kyc/w1/valid"));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.isValid).toBe(true);
  });

  test("POST /kyc/revoke revokes attestation", async () => {
    await post(app, "/api/v1/users/register", { wallet: "w1", nameHash: "0x1" });
    await post(app, "/api/v1/kyc/attest", {
      wallet: "w1",
      provider: KycProvider.Mock,
      statusHash: "0x1",
      expiresAt: new Date(Date.now() + 86400000).toISOString(),
    });
    await post(app, "/api/v1/kyc/revoke", { wallet: "w1", provider: KycProvider.Mock });
    const res = await app.handle(new Request("http://localhost/api/v1/kyc/w1/valid"));
    const json = await res.json();
    expect(json.data.isValid).toBe(false);
  });

  test("GET /users/:wallet includes email when wallet is linked to account", async () => {
    // Create app with a pre-seeded wallet repo
    const userRepo = new InMemoryUserRepository();
    const keyRepo = new InMemoryPublicKeyRepository();
    const kycRepo = new InMemoryKycAttestationRepository();
    const reputationRepo = new InMemoryReputationRepository();
    const walletRepo = new InMemoryAccountWalletRepository();
    // Seed wallet → email mapping
    walletRepo.accountEmails.set("acc-1", "alice@example.com");
    walletRepo.save({
      id: "aw-1",
      accountId: "acc-1",
      walletAddress: "w1",
      walletType: "external",
      encryptedSecretKey: null,
      isPrimary: true,
      createdAt: new Date(),
    });
    const service = new IdentityService(userRepo, keyRepo, kycRepo, reputationRepo, walletRepo);
    const testApp = new Elysia().use(identityRoutes(service));

    await post(testApp, "/api/v1/users/register", { wallet: "w1", nameHash: "0xabc" });
    const res = await testApp.handle(new Request("http://localhost/api/v1/users/w1"));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.email).toBe("alice@example.com");
  });

  test("GET /users/:wallet returns email as null when wallet not linked", async () => {
    await post(app, "/api/v1/users/register", { wallet: "w1", nameHash: "0xabc" });
    const res = await app.handle(new Request("http://localhost/api/v1/users/w1"));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.email).toBeNull();
  });
});

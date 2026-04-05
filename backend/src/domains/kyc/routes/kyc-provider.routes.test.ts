import { describe, test, expect, beforeEach } from "bun:test";
import { Elysia } from "elysia";
import { kycProviderRoutes } from "./kyc-provider.routes";
import { IdentityService } from "../../identity/services/identity.service";
import { InMemoryUserRepository } from "../../identity/repositories/user.repository.mock";
import { InMemoryPublicKeyRepository } from "../../identity/repositories/public-key.repository.mock";
import { InMemoryKycAttestationRepository } from "../../identity/repositories/kyc-attestation.repository.mock";
import { KycProvider } from "../../../shared/types";

function createApp() {
  const userRepo = new InMemoryUserRepository();
  const keyRepo = new InMemoryPublicKeyRepository();
  const kycRepo = new InMemoryKycAttestationRepository();
  const identityService = new IdentityService(userRepo, keyRepo, kycRepo);
  return { app: new Elysia().use(kycProviderRoutes(identityService)), identityService };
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

describe("KYC provider routes", () => {
  let app: any;
  let identityService: IdentityService;

  beforeEach(() => {
    const setup = createApp();
    app = setup.app;
    identityService = setup.identityService;
  });

  test("GET /providers lists all providers with status", async () => {
    const res = await app.handle(new Request("http://localhost/api/v1/kyc/providers"));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data).toHaveLength(4);

    const mock = json.data.find((p: any) => p.provider === KycProvider.Mock);
    expect(mock.enabled).toBe(true);

    const sumsub = json.data.find((p: any) => p.provider === KycProvider.Sumsub);
    expect(sumsub.enabled).toBe(false);
  });

  test("POST /start with Mock provider returns session URL", async () => {
    const res = await post(app, "/api/v1/kyc/start", {
      provider: KycProvider.Mock,
      walletAddress: "wallet1",
      email: "test@x.com",
    });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.sessionUrl).toContain("mock://verified");
  });

  test("POST /start with Sumsub returns 400 (not available)", async () => {
    const res = await post(app, "/api/v1/kyc/start", {
      provider: KycProvider.Sumsub,
      walletAddress: "wallet1",
      email: "test@x.com",
    });
    expect(res.status).toBe(400);
  });

  test("POST /webhook/255 (Mock) creates attestation", async () => {
    // Register user first
    await identityService.registerUser("wallet1", "0xhash");

    const res = await post(app, "/api/v1/kyc/webhook/255", {
      walletAddress: "wallet1",
      name: "Test User",
    });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.result.provider).toBe(KycProvider.Mock);
    expect(json.data.attestation.isValid).toBe(true);
  });

  test("POST /mock creates mock KYC attestation", async () => {
    await identityService.registerUser("mockWallet", "0xhash");

    const res = await post(app, "/api/v1/kyc/mock", { walletAddress: "mockWallet" });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.data.provider).toBe(KycProvider.Mock);
    expect(json.data.statusHash).toBeTruthy();
    expect(json.data.attestation.wallet).toBe("mockWallet");
    expect(json.data.attestation.isValid).toBe(true);
  });

  test("POST /mock returns 404 if user not registered", async () => {
    const res = await post(app, "/api/v1/kyc/mock", { walletAddress: "unknown" });
    expect(res.status).toBe(404);
  });
});

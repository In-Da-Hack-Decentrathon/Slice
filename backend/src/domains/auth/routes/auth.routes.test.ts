import { describe, test, expect, beforeEach } from "bun:test";
import { Elysia } from "elysia";
import { authRoutes } from "./auth.routes";
import { AuthService } from "../services/auth.service";
import { InMemoryAccountRepository } from "../repositories/account.repository.mock";
import { InMemorySessionRepository } from "../repositories/session.repository.mock";
import * as OTPAuth from "otpauth";
import { Keypair } from "@solana/web3.js";
import bs58 from "bs58";
import nacl from "tweetnacl";

function createApp() {
  const accountRepo = new InMemoryAccountRepository();
  const sessionRepo = new InMemorySessionRepository();
  const service = new AuthService(accountRepo, sessionRepo);
  return new Elysia().use(authRoutes(service));
}

function post(app: any, path: string, body: any, headers?: Record<string, string>) {
  return app.handle(
    new Request(`http://localhost${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(body),
    }),
  );
}

describe("Auth routes", () => {
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    app = createApp();
  });

  describe("TOTP flow", () => {
    test("register → verify → login → me → logout", async () => {
      // Register
      const regRes = await post(app, "/api/v1/auth/register/totp", { email: "alice@x.com" });
      expect(regRes.status).toBe(200);
      const regJson = await regRes.json();
      expect(regJson.data.walletType).toBe("custodial");
      expect(regJson.data.totpUri).toContain("otpauth://totp/");

      // Extract secret from URI
      const uri = new URL(regJson.data.totpUri);
      const secret = uri.searchParams.get("secret")!;
      const totp = new OTPAuth.TOTP({ secret: OTPAuth.Secret.fromBase32(secret), algorithm: "SHA1", digits: 6, period: 30 });

      // Verify TOTP setup
      const verifyRes = await post(app, "/api/v1/auth/verify-totp", {
        email: "alice@x.com",
        code: totp.generate(),
      });
      expect(verifyRes.status).toBe(200);
      const verifyJson = await verifyRes.json();
      const token = verifyJson.data.token;

      // Login
      const loginRes = await post(app, "/api/v1/auth/login/totp", {
        email: "alice@x.com",
        code: totp.generate(),
      });
      expect(loginRes.status).toBe(200);

      // Me
      const meRes = await app.handle(
        new Request("http://localhost/api/v1/auth/me", {
          headers: { Authorization: `Bearer ${token}` },
        }),
      );
      expect(meRes.status).toBe(200);
      const meJson = await meRes.json();
      expect(meJson.data.email).toBe("alice@x.com");

      // Logout
      const logoutRes = await post(app, "/api/v1/auth/logout", {}, {
        Authorization: `Bearer ${token}`,
      });
      expect(logoutRes.status).toBe(200);

      // Me after logout → 401 (invalid session)
      const meAfter = await app.handle(
        new Request("http://localhost/api/v1/auth/me", {
          headers: { Authorization: `Bearer ${token}` },
        }),
      );
      expect(meAfter.status).toBe(401);
    });

    test("GET /session after verify reflects onboardingComplete", async () => {
      const regRes = await post(app, "/api/v1/auth/register/totp", { email: "sess@x.com" });
      const regJson = await regRes.json();
      const uri = new URL(regJson.data.totpUri);
      const secret = uri.searchParams.get("secret")!;
      const totp = new OTPAuth.TOTP({ secret: OTPAuth.Secret.fromBase32(secret), algorithm: "SHA1", digits: 6, period: 30 });
      const verifyRes = await post(app, "/api/v1/auth/verify-totp", {
        email: "sess@x.com",
        code: totp.generate(),
      });
      const { token } = (await verifyRes.json()).data;
      const sessRes = await app.handle(
        new Request("http://localhost/api/v1/auth/session", {
          headers: { Authorization: `Bearer ${token}` },
        }),
      );
      expect(sessRes.status).toBe(200);
      const sessJson = await sessRes.json();
      expect(sessJson.data.onboardingComplete).toBe(true);
      expect(sessJson.data.authMethod).toBe("totp");
    });

    test("GET /onboarding/data-collection returns disclosure", async () => {
      const res = await app.handle(new Request("http://localhost/api/v1/auth/onboarding/data-collection"));
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.data.categories?.length).toBeGreaterThan(0);
    });
  });

  describe("Web3 flow", () => {
    test("register → login → me", async () => {
      const regRes = await post(app, "/api/v1/auth/register/web3", {
        email: "bob@x.com",
        walletAddress: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
      });
      expect(regRes.status).toBe(200);
      const regJson = await regRes.json();
      expect(regJson.data.walletType).toBe("external");
      const token = regJson.data.token;

      // Me
      const meRes = await app.handle(
        new Request("http://localhost/api/v1/auth/me", {
          headers: { Authorization: `Bearer ${token}` },
        }),
      );
      expect(meRes.status).toBe(200);
      const meJson = await meRes.json();
      expect(meJson.data.authMethod).toBe("web3");
      expect(meJson.data.connectedCluster).toBeNull();
    });

    test("login with existing wallet", async () => {
      await post(app, "/api/v1/auth/register/web3", {
        email: "bob@x.com",
        walletAddress: "wallet1",
      });
      const res = await post(app, "/api/v1/auth/login/web3", { walletAddress: "wallet1" });
      expect(res.status).toBe(200);
    });

    test("GET wallet/networks returns supported clusters", async () => {
      const res = await app.handle(new Request("http://localhost/api/v1/auth/wallet/networks"));
      expect(res.status).toBe(200);
      const j = await res.json();
      expect(j.data.chain).toBe("solana");
      expect(j.data.supportedClusters).toContain("devnet");
    });

    test("challenge + signed register + signed login", async () => {
      const kp = Keypair.generate();
      const addr = kp.publicKey.toBase58();

      const chReg = await post(app, "/api/v1/auth/wallet/challenge", {
        intent: "register",
        walletAddress: addr,
        email: "signed@x.com",
      });
      expect(chReg.status).toBe(200);
      const regPayload = await chReg.json();
      const regMsg = regPayload.data.message as string;
      const regSig = bs58.encode(nacl.sign.detached(new TextEncoder().encode(regMsg), kp.secretKey));

      const reg = await post(app, "/api/v1/auth/register/web3", {
        email: "signed@x.com",
        walletAddress: addr,
        challengeId: regPayload.data.challengeId,
        signature: regSig,
        cluster: "devnet",
      });
      expect(reg.status).toBe(200);

      const chLogin = await post(app, "/api/v1/auth/wallet/challenge", {
        intent: "login",
        walletAddress: addr,
      });
      const loginPayload = await chLogin.json();
      const loginMsg = loginPayload.data.message as string;
      const loginSig = bs58.encode(nacl.sign.detached(new TextEncoder().encode(loginMsg), kp.secretKey));

      const login = await post(app, "/api/v1/auth/login/web3", {
        walletAddress: addr,
        challengeId: loginPayload.data.challengeId,
        signature: loginSig,
        cluster: "devnet",
      });
      expect(login.status).toBe(200);
      const loginJson = await login.json();
      expect(loginJson.data.connectedCluster).toBe("devnet");
    });
  });
});

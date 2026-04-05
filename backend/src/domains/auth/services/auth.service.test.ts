import { describe, test, expect, beforeEach } from "bun:test";
import { AuthService } from "./auth.service";
import { InMemoryAccountRepository } from "../repositories/account.repository.mock";
import { InMemorySessionRepository } from "../repositories/session.repository.mock";
import { InMemoryAccountWalletRepository } from "../repositories/account-wallet.repository.mock";
import { AuthenticationError, ConflictError, ValidationError } from "../../../shared/errors";
import { Keypair } from "@solana/web3.js";
import bs58 from "bs58";
import nacl from "tweetnacl";
import * as OTPAuth from "otpauth";

describe("AuthService", () => {
  let service: AuthService;
  let accountRepo: InMemoryAccountRepository;
  let sessionRepo: InMemorySessionRepository;
  let walletRepo: InMemoryAccountWalletRepository;

  beforeEach(() => {
    accountRepo = new InMemoryAccountRepository();
    sessionRepo = new InMemorySessionRepository();
    walletRepo = new InMemoryAccountWalletRepository();
    service = new AuthService(accountRepo, sessionRepo, walletRepo);
  });

  describe("registerWithTotp", () => {
    test("creates account with custodial wallet and TOTP secret", async () => {
      const result = await service.registerWithTotp("alice@example.com");
      expect(result.account.email).toBe("alice@example.com");
      expect(result.account.authMethod).toBe("totp");
      expect(result.account.walletType).toBe("custodial");
      expect(result.account.walletAddress).toBeTruthy();
      expect(result.account.totpVerified).toBe(false);
      expect(result.totpUri).toContain("otpauth://totp/");
    });

    test("allows re-registration if TOTP not yet verified (new QR code)", async () => {
      const first = await service.registerWithTotp("alice@example.com");
      const second = await service.registerWithTotp("alice@example.com");
      expect(second.account.email).toBe("alice@example.com");
      // New secret generated — different QR code
      expect(second.account.totpSecret).not.toBe(first.account.totpSecret);
      expect(second.totpUri).toContain("otpauth://totp/");
    });

    test("throws ConflictError for verified duplicate email", async () => {
      const { account } = await service.registerWithTotp("alice@example.com");
      const totp = new OTPAuth.TOTP({ secret: account.totpSecret!, algorithm: "SHA1", digits: 6, period: 30 });
      await service.verifyTotpSetup(account.email, totp.generate());
      expect(service.registerWithTotp("alice@example.com")).rejects.toBeInstanceOf(ConflictError);
    });
  });

  describe("verifyTotpSetup", () => {
    test("verifies TOTP and creates session", async () => {
      const { account } = await service.registerWithTotp("alice@example.com");

      // Generate valid TOTP code from the secret
      const totp = new OTPAuth.TOTP({ secret: account.totpSecret!, algorithm: "SHA1", digits: 6, period: 30 });
      const code = totp.generate();

      const session = await service.verifyTotpSetup(account.email, code);
      expect(session.token).toBeTruthy();
      expect(session.walletAddress).toBe(account.walletAddress);
    });

    test("throws AuthenticationError for invalid code", async () => {
      await service.registerWithTotp("alice@example.com");
      expect(service.verifyTotpSetup("alice@example.com", "000000")).rejects.toBeInstanceOf(AuthenticationError);
    });
  });

  describe("loginWithTotp", () => {
    test("logs in with valid TOTP code", async () => {
      const { account } = await service.registerWithTotp("alice@example.com");
      // Verify setup first
      const totp = new OTPAuth.TOTP({ secret: account.totpSecret!, algorithm: "SHA1", digits: 6, period: 30 });
      await service.verifyTotpSetup(account.email, totp.generate());

      const session = await service.loginWithTotp(account.email, totp.generate());
      expect(session.token).toBeTruthy();
      expect(session.accountId).toBe(account.id);
    });

    test("throws AuthenticationError if TOTP not verified yet", async () => {
      const { account } = await service.registerWithTotp("alice@example.com");
      expect(service.loginWithTotp(account.email, "123456")).rejects.toBeInstanceOf(AuthenticationError);
    });

    test("throws AuthenticationError for unknown email (no enumeration)", async () => {
      expect(service.loginWithTotp("unknown@x.com", "123456")).rejects.toBeInstanceOf(AuthenticationError);
    });
  });

  describe("registerWithWeb3", () => {
    test("creates account with external wallet", async () => {
      const result = await service.registerWithWeb3(
        "bob@example.com",
        "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
      );
      expect(result.account.authMethod).toBe("web3");
      expect(result.account.walletType).toBe("external");
      expect(result.account.walletAddress).toBe("7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU");
      expect(result.session.token).toBeTruthy();
    });

    test("throws ConflictError for duplicate wallet", async () => {
      await service.registerWithWeb3("bob@x.com", "wallet1");
      expect(service.registerWithWeb3("alice@x.com", "wallet1")).rejects.toBeInstanceOf(ConflictError);
    });
  });

  describe("loginWithWeb3", () => {
    test("logs in with existing wallet", async () => {
      await service.registerWithWeb3("bob@x.com", "wallet1");
      const session = await service.loginWithWeb3("wallet1");
      expect(session.token).toBeTruthy();
    });

    test("throws AuthenticationError for unknown wallet (no enumeration)", async () => {
      expect(service.loginWithWeb3("unknown")).rejects.toBeInstanceOf(AuthenticationError);
    });

    test("login with signed challenge binds cluster on session", async () => {
      const kp = Keypair.generate();
      const addr = kp.publicKey.toBase58();
      await service.registerWithWeb3("w@x.com", addr);
      const ch = service.createWalletChallenge({ intent: "login", walletAddress: addr });
      const sig = bs58.encode(nacl.sign.detached(new TextEncoder().encode(ch.message), kp.secretKey));
      const session = await service.loginWithWeb3(addr, {
        challengeId: ch.challengeId,
        signature: sig,
        cluster: "devnet",
      });
      expect(session.connectedCluster).toBe("devnet");
    });
  });

  describe("validateSession", () => {
    test("returns account for valid session", async () => {
      const { session } = await service.registerWithWeb3("bob@x.com", "wallet1");
      const account = await service.validateSession(session.token);
      expect(account.email).toBe("bob@x.com");
    });

    test("throws AuthenticationError for invalid token", async () => {
      expect(service.validateSession("bad-token")).rejects.toBeInstanceOf(AuthenticationError);
    });
  });

  describe("logout", () => {
    test("invalidates session", async () => {
      const { session } = await service.registerWithWeb3("bob@x.com", "wallet1");
      await service.logout(session.token);
      expect(service.validateSession(session.token)).rejects.toBeInstanceOf(AuthenticationError);
    });
  });

  describe("wallet challenge & networks", () => {
    test("register challenge requires email", () => {
      expect(() =>
        service.createWalletChallenge({
          intent: "register",
          walletAddress: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
        }),
      ).toThrow(ValidationError);
    });

    test("registerWithWeb3 with proof creates session", async () => {
      const kp = Keypair.generate();
      const addr = kp.publicKey.toBase58();
      const ch = service.createWalletChallenge({
        intent: "register",
        walletAddress: addr,
        email: "new@x.com",
      });
      const sig = bs58.encode(nacl.sign.detached(new TextEncoder().encode(ch.message), kp.secretKey));
      const { session } = await service.registerWithWeb3("new@x.com", addr, {
        challengeId: ch.challengeId,
        signature: sig,
        cluster: "devnet",
      });
      expect(session.token).toBeTruthy();
      expect(session.connectedCluster).toBe("devnet");
    });

    test("validateWalletNetworkCluster marks unknown cluster unsupported", () => {
      const r = service.validateWalletNetworkCluster("fake-cluster");
      expect(r.supported).toBe(false);
      expect(r.code).toBe("UNSUPPORTED_NETWORK");
    });
  });

  describe("getProfile", () => {
    test("returns account profile by id", async () => {
      const { account } = await service.registerWithWeb3("bob@x.com", "wallet1");
      const profile = await service.getProfile(account.id);
      expect(profile.email).toBe("bob@x.com");
      expect(profile.walletAddress).toBe("wallet1");
    });
  });

  describe("getSessionStatus (Story 1 return visit)", () => {
    test("returns session summary without email", async () => {
      const { account } = await service.registerWithTotp("s1@x.com");
      const totp = new OTPAuth.TOTP({ secret: account.totpSecret!, algorithm: "SHA1", digits: 6, period: 30 });
      const session = await service.verifyTotpSetup(account.email, totp.generate());
      const status = await service.getSessionStatus(session.token);
      expect(status.onboardingComplete).toBe(true);
      expect(status.authMethod).toBe("totp");
      expect(status.walletType).toBe("custodial");
      expect(status.connectedCluster).toBeNull();
      expect(status.expiresAt).toBeTruthy();
    });

    test("throws AuthenticationError for bad token", async () => {
      expect(service.getSessionStatus("nope")).rejects.toBeInstanceOf(AuthenticationError);
    });
  });

  describe("getOnboardingDataCollectionDisclosure", () => {
    test("returns structured disclosure for FE", () => {
      const d = service.getOnboardingDataCollectionDisclosure();
      expect(d.version).toBeTruthy();
      expect(d.categories.length).toBeGreaterThan(0);
    });
  });

  describe("multi-wallet", () => {
    test("registerWithTotp creates wallet entry in walletRepo", async () => {
      const { account } = await service.registerWithTotp("alice@example.com");
      const wallets = await walletRepo.findByAccountId(account.id);
      expect(wallets).toHaveLength(1);
      expect(wallets[0].walletAddress).toBe(account.walletAddress);
      expect(wallets[0].walletType).toBe("custodial");
      expect(wallets[0].isPrimary).toBe(true);
    });

    test("registerWithWeb3 creates wallet entry in walletRepo", async () => {
      const { account } = await service.registerWithWeb3("bob@x.com", "ext-wallet-1");
      const wallets = await walletRepo.findByAccountId(account.id);
      expect(wallets).toHaveLength(1);
      expect(wallets[0].walletAddress).toBe("ext-wallet-1");
      expect(wallets[0].walletType).toBe("external");
      expect(wallets[0].isPrimary).toBe(true);
    });

    test("addWallet links additional wallet to account", async () => {
      const { account } = await service.registerWithWeb3("bob@x.com", "wallet-1");
      const added = await service.addWallet(account.id, "wallet-2", "external", null);
      expect(added.walletAddress).toBe("wallet-2");
      expect(added.isPrimary).toBe(false);

      const wallets = await walletRepo.findByAccountId(account.id);
      expect(wallets).toHaveLength(2);
    });

    test("addWallet throws ConflictError for already-linked wallet", async () => {
      const { account } = await service.registerWithWeb3("bob@x.com", "wallet-1");
      expect(service.addWallet(account.id, "wallet-1", "external", null)).rejects.toBeInstanceOf(ConflictError);
    });

    test("removeWallet removes non-primary wallet", async () => {
      const { account } = await service.registerWithWeb3("bob@x.com", "wallet-1");
      await service.addWallet(account.id, "wallet-2", "external", null);
      await service.removeWallet(account.id, "wallet-2");
      const wallets = await walletRepo.findByAccountId(account.id);
      expect(wallets).toHaveLength(1);
    });

    test("removeWallet throws ValidationError for primary wallet", async () => {
      const { account } = await service.registerWithWeb3("bob@x.com", "wallet-1");
      expect(service.removeWallet(account.id, "wallet-1")).rejects.toBeInstanceOf(ValidationError);
    });

    test("setPrimaryWallet changes primary wallet", async () => {
      const { account } = await service.registerWithWeb3("bob@x.com", "wallet-1");
      await service.addWallet(account.id, "wallet-2", "external", null);
      await service.setPrimaryWallet(account.id, "wallet-2");

      const wallets = await walletRepo.findByAccountId(account.id);
      const primary = wallets.find((w) => w.isPrimary);
      expect(primary?.walletAddress).toBe("wallet-2");
    });

    test("getSessionContext returns account with wallets array", async () => {
      const { account, session } = await service.registerWithWeb3("bob@x.com", "wallet-1");
      // Need to sync wallets to accountRepo for findByIdWithWallets
      const wallets = await walletRepo.findByAccountId(account.id);
      for (const w of wallets) accountRepo.wallets.set(w.id, w);

      const ctx = await service.getSessionContext(session.token);
      expect(ctx.account.email).toBe("bob@x.com");
      expect(ctx.account.wallets).toHaveLength(1);
      expect(ctx.account.wallets![0].walletAddress).toBe("wallet-1");
    });
  });
});

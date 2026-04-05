import { Keypair } from "@solana/web3.js";
import bs58 from "bs58";
import * as OTPAuth from "otpauth";
import type { IAccountRepository } from "../repositories/account.repository";
import type { ISessionRepository } from "../repositories/session.repository";
import type { IAccountWalletRepository } from "../repositories/account-wallet.repository";
import type { Account } from "../entities/account";
import type { AccountWallet } from "../entities/account-wallet";
import type { Session } from "../entities/session";
import { AuthenticationError, ConflictError, NotFoundError, ValidationError } from "../../../shared/errors";
import { AUTH_WIRE } from "../auth-wire-messages";
import { onboardingDataCollectionDisclosure } from "../onboarding-disclosure";
import { config, inferSolanaClusterFromRpcUrl } from "../../../config";
import { verifySolanaWalletSignature } from "../wallet-signature";

const SESSION_TTL = 24 * 60 * 60 * 1000; // 24h

export type WalletProof = {
  challengeId: string;
  signature: string;
  /** Client-reported Solana cluster; stored on the session when present. */
  cluster?: string | null;
};

type StoredChallenge = {
  intent: "login" | "register";
  message: string;
  walletAddress: string;
  email?: string;
  expiresAt: number;
};

export type WalletChallenge = {
  challengeId: string;
  message: string;
  expiresAt: Date;
};

export class AuthService {
  private challenges = new Map<string, StoredChallenge>();

  constructor(
    private accountRepo: IAccountRepository,
    private sessionRepo: ISessionRepository,
    private walletRepo?: IAccountWalletRepository,
  ) {}

  getWalletNetworkInfo(): {
    supportedClusters: string[];
    serverCluster: string;
    chain: "solana";
  } {
    return {
      supportedClusters: [...config.supportedSolanaClusters],
      serverCluster: inferSolanaClusterFromRpcUrl(config.solanaRpcUrl),
      chain: "solana",
    };
  }

  validateWalletNetworkCluster(cluster: string): {
    supported: boolean;
    code: "OK" | "UNSUPPORTED_NETWORK";
    userMessage: string;
    serverCluster: string;
  } {
    const trimmed = cluster.trim();
    const supported = config.supportedSolanaClusters.includes(trimmed);
    const serverCluster = inferSolanaClusterFromRpcUrl(config.solanaRpcUrl);
    if (supported) {
      return {
        supported: true,
        code: "OK",
        userMessage: "Network is supported.",
        serverCluster,
      };
    }
    return {
      supported: false,
      code: "UNSUPPORTED_NETWORK",
      userMessage:
        `Solana cluster "${trimmed}" is not enabled for this app. Supported: ${config.supportedSolanaClusters.join(", ")}. ` +
        `You can switch wallet network or contact support.`,
      serverCluster,
    };
  }

  createWalletChallenge(params: {
    intent: "login" | "register";
    walletAddress: string;
    email?: string;
  }): WalletChallenge {
    this.pruneExpiredChallenges();

    if (params.intent === "register") {
      if (!params.email?.trim()) {
        throw new ValidationError("email is required for wallet registration challenges");
      }
    }

    const challengeId = crypto.randomUUID();
    const expiresAt = new Date(Date.now() + config.walletChallengeTtlMs);
    const expiresIso = expiresAt.toISOString();

    const message =
      params.intent === "login"
        ? [
            "Slide",
            "Action: wallet-login",
            `Wallet: ${params.walletAddress}`,
            `Nonce: ${challengeId}`,
            `Expires: ${expiresIso}`,
          ].join("\n")
        : [
            "Slide",
            "Action: wallet-register",
            `Email: ${params.email!.trim()}`,
            `Wallet: ${params.walletAddress}`,
            `Nonce: ${challengeId}`,
            `Expires: ${expiresIso}`,
          ].join("\n");

    this.challenges.set(challengeId, {
      intent: params.intent,
      message,
      walletAddress: params.walletAddress,
      email: params.email?.trim(),
      expiresAt: expiresAt.getTime(),
    });

    return { challengeId, message, expiresAt };
  }

  /**
   * Current account plus session binding (wallet cluster) for `/auth/me`.
   * Loads all linked wallets when walletRepo is available.
   */
  async getSessionContext(token: string): Promise<{ account: Account; connectedCluster: string | null; isAdmin: boolean }> {
    const session = await this.sessionRepo.findByToken(token);
    if (!session) {
      throw new AuthenticationError(AUTH_WIRE.sessionInvalid);
    }
    const account = this.walletRepo
      ? await this.accountRepo.findByIdWithWallets(session.accountId)
      : await this.accountRepo.findById(session.accountId);
    if (!account) {
      throw new AuthenticationError(AUTH_WIRE.sessionInvalid);
    }
    return {
      account,
      connectedCluster: session.connectedCluster ?? null,
      isAdmin: config.adminEmails.includes(account.email),
    };
  }

  /**
   * Register with TOTP (simple users).
   * Backend generates custodial Solana wallet — user never sees private key.
   *
   * If the email was already registered but TOTP was never verified,
   * regenerate the TOTP secret (allows QR re-scan) instead of throwing ConflictError.
   */
  async registerWithTotp(email: string): Promise<{ account: Account; totpUri: string }> {
    const existing = await this.accountRepo.findByEmail(email);

    if (existing) {
      if (existing.totpVerified) {
        throw new ConflictError(`Email already registered: ${email}`);
      }
      // Allow re-registration: regenerate TOTP secret so user can re-scan QR
      const secret = new OTPAuth.Secret();
      const totp = new OTPAuth.TOTP({
        issuer: "Slide",
        label: email,
        algorithm: "SHA1",
        digits: 6,
        period: 30,
        secret,
      });
      await this.accountRepo.update(existing.id, { totpSecret: secret.base32 });
      return { account: { ...existing, totpSecret: secret.base32 }, totpUri: totp.toString() };
    }

    // Generate custodial wallet
    const keypair = Keypair.generate();
    const walletAddress = keypair.publicKey.toBase58();
    const secretKeyBs58 = bs58.encode(keypair.secretKey);

    // Generate TOTP secret
    const secret = new OTPAuth.Secret();
    const totp = new OTPAuth.TOTP({
      issuer: "Slide",
      label: email,
      algorithm: "SHA1",
      digits: 6,
      period: 30,
      secret,
    });

    const now = new Date();
    const account: Account = {
      id: crypto.randomUUID(),
      email,
      authMethod: "totp",
      totpSecret: secret.base32,
      totpVerified: false,
      walletAddress,
      walletType: "custodial",
      encryptedSecretKey: secretKeyBs58, // TODO: encrypt via KMS in production
      createdAt: now,
      updatedAt: now,
    };

    await this.accountRepo.save(account);
    if (this.walletRepo) {
      await this.walletRepo.save({
        id: crypto.randomUUID(),
        accountId: account.id,
        walletAddress,
        walletType: "custodial",
        encryptedSecretKey: secretKeyBs58,
        isPrimary: true,
        createdAt: now,
      });
    }
    return { account, totpUri: totp.toString() };
  }

  /**
   * Verify TOTP setup — user enters code from authenticator app.
   * Creates first session on success.
   */
  async verifyTotpSetup(email: string, code: string): Promise<Session> {
    const account = await this.accountRepo.findByEmail(email);
    if (!account?.totpSecret || !this.validateTotpCode(account.totpSecret, code)) {
      throw new AuthenticationError(AUTH_WIRE.verifyTotpFailed);
    }

    await this.accountRepo.update(account.id, { totpVerified: true });
    return this.createSession(account, null);
  }

  /**
   * Login with TOTP (returning users).
   */
  async loginWithTotp(email: string, code: string): Promise<Session> {
    const account = await this.accountRepo.findByEmail(email);
    if (!account?.totpVerified || !account.totpSecret || !this.validateTotpCode(account.totpSecret, code)) {
      throw new AuthenticationError(AUTH_WIRE.loginTotpFailed);
    }

    return this.createSession(account, null);
  }

  /**
   * Register with Web3 wallet (advanced users).
   * Pass `proof` from `createWalletChallenge` + wallet signature for verified registration.
   */
  async registerWithWeb3(
    email: string,
    walletAddress: string,
    proof?: WalletProof,
  ): Promise<{ account: Account; session: Session }> {
    if (proof) {
      this.assertOptionalClusterAllowed(proof.cluster);
      const ch = this.takeChallengeForProof(proof.challengeId, "register", walletAddress, email);
      if (!verifySolanaWalletSignature(walletAddress, ch.message, proof.signature)) {
        throw new AuthenticationError(AUTH_WIRE.loginWeb3Failed);
      }
    }

    const existingEmail = await this.accountRepo.findByEmail(email);
    if (existingEmail) {
      throw new ConflictError(`Email already registered: ${email}`);
    }

    const existingWallet = await this.accountRepo.findByWallet(walletAddress);
    if (existingWallet) {
      throw new ConflictError(`Wallet already registered: ${walletAddress}`);
    }

    const now = new Date();
    const account: Account = {
      id: crypto.randomUUID(),
      email,
      authMethod: "web3",
      totpSecret: null,
      totpVerified: false,
      walletAddress,
      walletType: "external",
      encryptedSecretKey: null,
      createdAt: now,
      updatedAt: now,
    };

    await this.accountRepo.save(account);
    if (this.walletRepo) {
      await this.walletRepo.save({
        id: crypto.randomUUID(),
        accountId: account.id,
        walletAddress,
        walletType: "external",
        encryptedSecretKey: null,
        isPrimary: true,
        createdAt: now,
      });
    }
    const session = await this.createSession(account, proof?.cluster ?? null);
    return { account, session };
  }

  /**
   * Login with Web3 wallet.
   * Pass `proof` (challenge + signature) for verified reconnect / wallet-connect flows.
   */
  async loginWithWeb3(walletAddress: string, proof?: WalletProof): Promise<Session> {
    if (proof) {
      this.assertOptionalClusterAllowed(proof.cluster);
      const ch = this.takeChallengeForProof(proof.challengeId, "login", walletAddress);
      if (!verifySolanaWalletSignature(walletAddress, ch.message, proof.signature)) {
        throw new AuthenticationError(AUTH_WIRE.loginWeb3Failed);
      }
    }

    const account = await this.accountRepo.findByWallet(walletAddress);
    if (!account) {
      throw new AuthenticationError(AUTH_WIRE.loginWeb3Failed);
    }
    return this.createSession(account, proof?.cluster ?? null);
  }

  /**
   * Validate session token. Returns account if valid.
   */
  async validateSession(token: string): Promise<Account> {
    const session = await this.sessionRepo.findByToken(token);
    if (!session) {
      throw new AuthenticationError(AUTH_WIRE.sessionInvalid);
    }

    const account = await this.accountRepo.findById(session.accountId);
    if (!account) {
      throw new AuthenticationError(AUTH_WIRE.sessionInvalid);
    }

    return account;
  }

  /**
   * Lightweight session probe for return visits (Story 1) — no email in the payload.
   */
  async getSessionStatus(token: string): Promise<{
    expiresAt: string;
    onboardingComplete: boolean;
    authMethod: Account["authMethod"];
    walletType: Account["walletType"];
    connectedCluster: string | null;
    isAdmin: boolean;
  }> {
    const session = await this.sessionRepo.findByToken(token);
    if (!session) {
      throw new AuthenticationError(AUTH_WIRE.sessionInvalid);
    }
    const account = await this.accountRepo.findById(session.accountId);
    if (!account) {
      throw new AuthenticationError(AUTH_WIRE.sessionInvalid);
    }
    const onboardingComplete = account.authMethod === "web3" ? true : account.totpVerified;
    return {
      expiresAt: session.expiresAt.toISOString(),
      onboardingComplete,
      authMethod: account.authMethod,
      walletType: account.walletType,
      connectedCluster: session.connectedCluster ?? null,
      isAdmin: config.adminEmails.includes(account.email),
    };
  }

  getOnboardingDataCollectionDisclosure(): typeof onboardingDataCollectionDisclosure {
    return onboardingDataCollectionDisclosure;
  }

  /**
   * Logout — invalidate session.
   */
  async logout(token: string): Promise<void> {
    await this.sessionRepo.deleteByToken(token);
  }

  // --- Multi-wallet management ---

  /**
   * Link an additional wallet to an existing account.
   * For external wallets, pass `proof` to verify ownership.
   */
  async addWallet(
    accountId: string,
    walletAddress: string,
    walletType: "custodial" | "external",
    encryptedSecretKey: string | null,
    proof?: WalletProof,
  ): Promise<AccountWallet> {
    if (!this.walletRepo) throw new ValidationError("Multi-wallet support is not enabled");

    if (walletType === "external" && proof) {
      this.assertOptionalClusterAllowed(proof.cluster);
      const ch = this.takeChallengeForProof(proof.challengeId, "login", walletAddress);
      if (!verifySolanaWalletSignature(walletAddress, ch.message, proof.signature)) {
        throw new AuthenticationError(AUTH_WIRE.loginWeb3Failed);
      }
    }

    // Check wallet is not already linked to any account
    const existing = await this.walletRepo.findByWallet(walletAddress);
    if (existing) {
      throw new ConflictError(`Wallet already linked: ${walletAddress}`);
    }

    const wallet: AccountWallet = {
      id: crypto.randomUUID(),
      accountId,
      walletAddress,
      walletType,
      encryptedSecretKey,
      isPrimary: false,
      createdAt: new Date(),
    };
    await this.walletRepo.save(wallet);

    // Also update legacy accounts.walletAddress if this is the first wallet
    // (should not happen normally, but defensive)
    return wallet;
  }

  /**
   * Unlink a wallet from an account. Cannot remove the primary wallet.
   */
  async removeWallet(accountId: string, walletAddress: string): Promise<void> {
    if (!this.walletRepo) throw new ValidationError("Multi-wallet support is not enabled");

    const wallet = await this.walletRepo.findByWallet(walletAddress);
    if (!wallet || wallet.accountId !== accountId) {
      throw new NotFoundError("Wallet", walletAddress);
    }
    if (wallet.isPrimary) {
      throw new ValidationError("Cannot remove primary wallet. Set another wallet as primary first.");
    }
    await this.walletRepo.delete(wallet.id);
  }

  /**
   * Set a wallet as the primary wallet for an account.
   */
  async setPrimaryWallet(accountId: string, walletAddress: string): Promise<void> {
    if (!this.walletRepo) throw new ValidationError("Multi-wallet support is not enabled");

    const wallet = await this.walletRepo.findByWallet(walletAddress);
    if (!wallet || wallet.accountId !== accountId) {
      throw new NotFoundError("Wallet", walletAddress);
    }
    await this.walletRepo.setPrimary(accountId, wallet.id);

    // Update legacy accounts.walletAddress to keep backward compat
    await this.accountRepo.update(accountId, {
      walletAddress: wallet.walletAddress,
      walletType: wallet.walletType,
    } as Partial<Account>);
  }

  /**
   * Get account by email with all linked wallets.
   */
  async getAccountByEmail(email: string): Promise<Account> {
    const account = await this.accountRepo.findByEmailWithWallets(email);
    if (!account) {
      throw new NotFoundError("Account", email);
    }
    return account;
  }

  /**
   * Search accounts by email prefix. Returns accounts with their wallets.
   */
  async searchAccounts(
    q: string,
    limit: number,
    offset: number,
  ): Promise<{ accounts: Account[]; total: number }> {
    if (!this.walletRepo) throw new ValidationError("Multi-wallet support is not enabled");

    const { accounts: matched, total } = await this.walletRepo.searchByEmailPrefix(q, limit, offset);
    const results: Account[] = [];
    for (const { id } of matched) {
      const account = await this.accountRepo.findByIdWithWallets(id);
      if (account) results.push(account);
    }
    return { accounts: results, total };
  }

  /**
   * Get account profile.
   */
  async getProfile(accountId: string): Promise<Account> {
    const account = await this.accountRepo.findById(accountId);
    if (!account) {
      throw new NotFoundError("Account", accountId);
    }
    return account;
  }

  private validateTotpCode(secret: string, code: string): boolean {
    const totp = new OTPAuth.TOTP({
      secret: OTPAuth.Secret.fromBase32(secret),
      algorithm: "SHA1",
      digits: 6,
      period: 30,
    });
    const delta = totp.validate({ token: code, window: 1 });
    return delta !== null;
  }

  private pruneExpiredChallenges(): void {
    const now = Date.now();
    for (const [id, ch] of this.challenges) {
      if (ch.expiresAt <= now) this.challenges.delete(id);
    }
  }

  private assertOptionalClusterAllowed(cluster: string | null | undefined): void {
    if (cluster == null || cluster === "") return;
    const r = this.validateWalletNetworkCluster(cluster);
    if (!r.supported) {
      throw new ValidationError(r.userMessage);
    }
  }

  private takeChallengeForProof(
    challengeId: string,
    intent: "login" | "register",
    walletAddress: string,
    email?: string,
  ): StoredChallenge {
    this.pruneExpiredChallenges();
    const ch = this.challenges.get(challengeId);
    if (!ch || ch.expiresAt <= Date.now()) {
      throw new AuthenticationError(AUTH_WIRE.loginWeb3Failed);
    }
    if (ch.intent !== intent || ch.walletAddress !== walletAddress) {
      throw new AuthenticationError(AUTH_WIRE.loginWeb3Failed);
    }
    if (intent === "register") {
      const em = email?.trim();
      if (!em || ch.email !== em) {
        throw new AuthenticationError(AUTH_WIRE.loginWeb3Failed);
      }
    }
    this.challenges.delete(challengeId);
    return ch;
  }

  private async createSession(account: Account, connectedCluster: string | null): Promise<Session> {
    const session: Session = {
      token: crypto.randomUUID(),
      accountId: account.id,
      walletAddress: account.walletAddress,
      connectedCluster,
      expiresAt: new Date(Date.now() + SESSION_TTL),
      createdAt: new Date(),
    };
    await this.sessionRepo.save(session);
    return session;
  }
}

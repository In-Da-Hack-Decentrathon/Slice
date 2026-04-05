import { api } from "@/lib/api/client";
import type { Account, AuthSession, WalletType } from "../entities/user";

export interface SessionStatus {
  expiresAt: string;
  onboardingComplete: boolean;
  authMethod: "totp" | "web3";
  walletType: "custodial" | "external";
  connectedCluster: string | null;
}

export interface DataCollectionCategory {
  category: string;
  purpose: string;
}

export interface DataCollectionInfo {
  summary: string;
  categories: DataCollectionCategory[];
  errors: string;
}

export interface WalletChallenge {
  challengeId: string;
  message: string;
  expiresAt: string;
}

export interface WalletNetworks {
  supportedClusters: string[];
  serverCluster: string;
  chain: string;
}

export interface NetworkValidation {
  supported: boolean;
  code: string;
  userMessage: string;
  serverCluster: string;
}

export interface AuthRepository {
  registerTotp(email: string): Promise<{
    accountId: string;
    email: string;
    walletAddress: string;
    walletType: string;
    totpUri: string;
  }>;
  verifyTotp(email: string, code: string): Promise<AuthSession>;
  loginTotp(email: string, code: string): Promise<AuthSession>;
  getChallenge(
    intent: "register" | "login",
    walletAddress: string,
    email?: string,
  ): Promise<WalletChallenge>;
  getNetworks(): Promise<WalletNetworks>;
  validateNetwork(cluster: string): Promise<NetworkValidation>;
  registerWeb3(data: {
    email: string;
    walletAddress: string;
    challengeId?: string;
    signature?: string;
    cluster?: string;
  }): Promise<AuthSession & { accountId: string; walletAddress: string; walletType: string; connectedCluster?: string }>;
  loginWeb3(data: {
    walletAddress: string;
    challengeId?: string;
    signature?: string;
    cluster?: string;
  }): Promise<AuthSession & { connectedCluster?: string }>;
  getMe(): Promise<Account>;
  getSession(): Promise<SessionStatus>;
  getDataCollection(): Promise<DataCollectionInfo>;
  logout(): Promise<void>;
  addWallet(data: {
    walletAddress: string;
    walletType: WalletType;
    challengeId?: string;
    signature?: string;
    cluster?: string;
  }): Promise<void>;
  removeWallet(walletAddress: string): Promise<void>;
  setPrimaryWallet(walletAddress: string): Promise<void>;
}

export const authRepository: AuthRepository = {
  async registerTotp(email) {
    return api.post("/api/v1/auth/register/totp", { email });
  },

  async verifyTotp(email, code) {
    return api.post("/api/v1/auth/verify-totp", { email, code });
  },

  async loginTotp(email, code) {
    return api.post("/api/v1/auth/login/totp", { email, code });
  },

  async getChallenge(intent, walletAddress, email) {
    return api.post("/api/v1/auth/wallet/challenge", {
      intent,
      walletAddress,
      ...(email ? { email } : {}),
    });
  },

  async getNetworks() {
    return api.get("/api/v1/auth/wallet/networks");
  },

  async validateNetwork(cluster) {
    return api.post("/api/v1/auth/wallet/validate-network", { cluster });
  },

  async registerWeb3(data) {
    return api.post("/api/v1/auth/register/web3", data);
  },

  async loginWeb3(data) {
    return api.post("/api/v1/auth/login/web3", data);
  },

  async getMe() {
    return api.get("/api/v1/auth/me");
  },

  async getSession() {
    return api.get("/api/v1/auth/session");
  },

  async getDataCollection() {
    return api.get("/api/v1/auth/onboarding/data-collection");
  },

  async logout() {
    await api.post("/api/v1/auth/logout");
  },

  async addWallet(data) {
    await api.post("/api/v1/auth/wallets/add", data);
  },

  async removeWallet(walletAddress) {
    await api.delete(`/api/v1/auth/wallets/${encodeURIComponent(walletAddress)}`);
  },

  async setPrimaryWallet(walletAddress) {
    await api.put(`/api/v1/auth/wallets/${encodeURIComponent(walletAddress)}/primary`);
  },
};

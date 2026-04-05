import type { AuthRepository } from "./auth.repository";
import type { Account } from "../entities/user";

export const mockAccount: Account = {
  id: "550e8400-e29b-41d4-a716-446655440000",
  email: "alice@example.com",
  authMethod: "totp",
  walletAddress: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
  walletType: "custodial",
  isAdmin: false,
  connectedCluster: null,
  createdAt: "2026-03-28T00:00:00Z",
  updatedAt: "2026-03-28T00:00:00Z",
};

export function createMockAuthRepository(): AuthRepository {
  return {
    async registerTotp(email) {
      return {
        accountId: mockAccount.id,
        email,
        walletAddress: mockAccount.walletAddress,
        walletType: "custodial",
        totpUri: `otpauth://totp/Slice:${email}?issuer=Slice&secret=JBSWY3DPEHPK3PXP&algorithm=SHA1&digits=6&period=30`,
      };
    },
    async verifyTotp() {
      return { token: "mock-token-123", expiresAt: "2026-03-29T01:00:00Z" };
    },
    async loginTotp() {
      return { token: "mock-token-123", expiresAt: "2026-03-29T01:00:00Z" };
    },
    async getChallenge(_intent, walletAddress) {
      return {
        challengeId: "mock-challenge-id",
        message: `Slice\nAction: wallet-register\nWallet: ${walletAddress}\nNonce: mock-nonce\nExpires: 2026-03-29T01:10:00Z`,
        expiresAt: "2026-03-29T01:10:00Z",
      };
    },
    async getNetworks() {
      return {
        supportedClusters: ["mainnet-beta", "devnet", "testnet"],
        serverCluster: "devnet",
        chain: "solana",
      };
    },
    async validateNetwork() {
      return {
        supported: true,
        code: "OK",
        userMessage: "Network is supported.",
        serverCluster: "devnet",
      };
    },
    async registerWeb3(data) {
      return {
        accountId: mockAccount.id,
        walletAddress: data.walletAddress,
        walletType: "external",
        token: "mock-token-123",
        expiresAt: "2026-03-29T01:00:00Z",
        connectedCluster: "devnet",
      };
    },
    async loginWeb3() {
      return { token: "mock-token-123", expiresAt: "2026-03-29T01:00:00Z", connectedCluster: "devnet" };
    },
    async getMe() {
      return mockAccount;
    },
    async getSession() {
      return {
        expiresAt: "2026-03-29T01:00:00Z",
        onboardingComplete: true,
        authMethod: "totp" as const,
        walletType: "custodial" as const,
        connectedCluster: null,
      };
    },
    async getDataCollection() {
      return {
        summary: "Mock data collection info",
        categories: [],
        errors: "",
      };
    },
    async logout() {},
    async addWallet() {},
    async removeWallet() {},
    async setPrimaryWallet() {},
  };
}

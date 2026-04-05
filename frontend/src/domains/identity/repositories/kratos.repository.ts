import { kratosApi } from "@/lib/api/kratos-client";

export interface KratosSession {
  recognitionModel: string;
  visitorId: string;
  kratosIdentityId: string;
  walletVerified: boolean;
  walletVerifiedAddress: string | null;
  kratos: {
    id: string;
    active: boolean;
    identity: { id: string };
  };
}

export interface OnboardingStatus {
  complete: boolean;
  recognitionModel: string;
  visitorId: string;
  completedAt: string | null;
}

export interface OnboardingCompleteResult {
  ok: boolean;
  visitorId: string;
  completedAt: string;
}

export interface SupportedChain {
  chainId: number;
  name: string;
}

export interface WalletReport {
  ok: boolean;
  status: string;
  address: string;
  chainId: number;
}

export interface WalletStatus {
  status: string;
  address: string | null;
  chainId: number | null;
  walletVerified: boolean;
}

export interface WalletLinkNonce {
  nonce: string;
  issuedAt: string;
  expiresAt: string;
  kratosIdentityId: string;
  message: string;
}

export interface WalletLinkVerifyResult {
  ok: boolean;
  kratosIdentityId: string;
  address: string;
  verifiedAt: string;
  kratosTraitSync: string;
}

export interface KratosRepository {
  getSession(): Promise<KratosSession>;
  getOnboardingStatus(): Promise<OnboardingStatus>;
  completeOnboarding(privacyAcknowledged: boolean): Promise<OnboardingCompleteResult>;
  getSupportedNetworks(): Promise<{ chains: SupportedChain[] }>;
  validateNetwork(chainId: number): Promise<{ supported: boolean; chainId: number }>;
  reportWallet(address: string, chainId: number): Promise<WalletReport>;
  getWalletStatus(): Promise<WalletStatus>;
  getWalletLinkNonce(): Promise<WalletLinkNonce>;
  verifyWalletLink(
    message: string,
    signature: string,
    address: string,
  ): Promise<WalletLinkVerifyResult>;
}

export const kratosRepository: KratosRepository = {
  async getSession() {
    return kratosApi.get("/v1/auth/session");
  },

  async getOnboardingStatus() {
    return kratosApi.get("/v1/onboarding/status");
  },

  async completeOnboarding(privacyAcknowledged) {
    return kratosApi.post("/v1/onboarding/complete", { privacyAcknowledged });
  },

  async getSupportedNetworks() {
    return kratosApi.get("/v1/network/supported");
  },

  async validateNetwork(chainId) {
    return kratosApi.get(`/v1/network/validate?chainId=${chainId}`);
  },

  async reportWallet(address, chainId) {
    return kratosApi.post("/v1/wallet/report", { address, chainId });
  },

  async getWalletStatus() {
    return kratosApi.get("/v1/wallet/status");
  },

  async getWalletLinkNonce() {
    return kratosApi.get("/v1/wallet/link/nonce");
  },

  async verifyWalletLink(message, signature, address) {
    return kratosApi.post("/v1/wallet/link/verify", { message, signature, address });
  },
};

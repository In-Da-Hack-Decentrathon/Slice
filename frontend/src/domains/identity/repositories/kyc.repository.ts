import { api } from "@/lib/api/client";
import type { KycAttestation, KycProvider } from "../entities/user";

export interface KycRepository {
  getProviders(): Promise<KycProvider[]>;
  startKyc(provider: number, walletAddress: string, email: string): Promise<{ sessionUrl: string }>;
  submitMockKyc(walletAddress: string): Promise<{ attestation: KycAttestation }>;
  getAttestations(wallet: string): Promise<KycAttestation[]>;
  checkValidity(wallet: string): Promise<{ isValid: boolean }>;
  /** Create attestation (Oracle) */
  createAttestation(input: {
    wallet: string;
    provider: number;
    statusHash: string;
    expiresAt: string;
  }): Promise<KycAttestation>;
  /** Revoke attestation (Oracle) */
  revokeAttestation(wallet: string, provider: number): Promise<{ ok: true }>;
  /** Per-provider webhook */
  webhook(provider: number, input: {
    walletAddress: string;
    name: string;
  }): Promise<{ result: unknown; attestation: KycAttestation }>;
}

export const kycRepository: KycRepository = {
  async getProviders() {
    return api.get("/api/v1/kyc/providers");
  },
  async startKyc(provider, walletAddress, email) {
    return api.post("/api/v1/kyc/start", { provider, walletAddress, email });
  },
  async submitMockKyc(walletAddress) {
    return api.post("/api/v1/kyc/mock", { walletAddress });
  },
  async getAttestations(wallet) {
    return api.get(`/api/v1/kyc/${encodeURIComponent(wallet)}`);
  },
  async checkValidity(wallet) {
    return api.get(`/api/v1/kyc/${encodeURIComponent(wallet)}/valid`);
  },
  async createAttestation(input) {
    return api.post("/api/v1/kyc/attest", input);
  },
  async revokeAttestation(wallet, provider) {
    return api.post("/api/v1/kyc/revoke", { wallet, provider });
  },
  async webhook(provider, input) {
    return api.post(`/api/v1/kyc/webhook/${provider}`, input);
  },
};

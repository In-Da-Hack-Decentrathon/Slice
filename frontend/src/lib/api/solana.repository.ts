import { kratosApi } from "./kratos-client";

export interface SolanaHealth {
  ok: boolean;
  cluster: string;
  rpcUrl: string;
  slot: number;
}

export interface GlobalState {
  ok: boolean;
  cluster: string;
  programId: string;
  globalPda: string;
  initialized: boolean;
  globalState: {
    totalActiveNotaries: number;
    emergencyMode: boolean;
  };
}

export interface SolanaRepository {
  getHealth(): Promise<SolanaHealth>;
  getNotaryGlobalState(): Promise<GlobalState>;
}

export const solanaRepository: SolanaRepository = {
  async getHealth() {
    return kratosApi.get("/v1/solana/health");
  },
  async getNotaryGlobalState() {
    return kratosApi.get("/v1/solana/notary/global-state");
  },
};

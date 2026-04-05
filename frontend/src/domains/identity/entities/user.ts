export type AuthMethod = "totp" | "web3";
export type WalletType = "custodial" | "external";
export type Role =
  | "regular"
  | "verifier"
  | "appraiser"
  | "lawyer"
  | "notary"
  | "admin";

export interface Account {
  id: string;
  email: string;
  authMethod: AuthMethod;
  walletAddress: string;
  walletType: WalletType;
  isAdmin: boolean;
  connectedCluster: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface User {
  wallet: string;
  name: string;
  email: string;
  nameHash: string;
  role: Role;
  createdAt: string;
}

export interface UserReputation {
  wallet: string;
  role: Role;
  ratingScore: number;
  successfulDeals: number;
  failedDeals: number;
  totalVotesCast: number;
  stakeLamports: number;
  createdAt: string;
  updatedAt: string;
}

export interface PublicKeyRecord {
  publicKeyHash: string;
  publicKey: string;
  ownerWallet: string;
  ownerNameHash: string;
  rightGrantedBy: string;
  isActive: boolean;
  createdAt: string;
}

export interface KycAttestation {
  wallet: string;
  provider: number;
  statusHash: string;
  verifiedAt: string;
  expiresAt: string;
  isValid: boolean;
}

export interface KycProvider {
  provider: number;
  name: string;
  enabled: boolean;
}

export interface AuthSession {
  token: string;
  expiresAt: string;
}

import type { AccountWallet } from "./account-wallet";

export type AuthMethod = "totp" | "web3";

export interface Account {
  id: string;
  email: string;
  authMethod: AuthMethod;
  totpSecret: string | null; // TOTP secret for authenticator app
  totpVerified: boolean; // true after first successful TOTP verification
  walletAddress: string; // Solana wallet (custodial or user-provided) — deprecated, use wallets[]
  walletType: "custodial" | "external"; // custodial = backend-managed keypair — deprecated, use wallets[]
  encryptedSecretKey: string | null; // custodial only: bs58-encoded secret key (TODO: encrypt via KMS)
  wallets?: AccountWallet[]; // all linked wallets (populated when loaded with wallets)
  createdAt: Date;
  updatedAt: Date;
}

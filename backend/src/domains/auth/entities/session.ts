export interface Session {
  token: string;
  accountId: string;
  walletAddress: string;
  /** Solana cluster the client reported at connect (e.g. mainnet-beta, devnet). */
  connectedCluster: string | null;
  expiresAt: Date;
  createdAt: Date;
}

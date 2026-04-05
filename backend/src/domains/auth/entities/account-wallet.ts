export interface AccountWallet {
  id: string;
  accountId: string;
  walletAddress: string;
  walletType: "custodial" | "external";
  encryptedSecretKey: string | null;
  isPrimary: boolean;
  createdAt: Date;
}

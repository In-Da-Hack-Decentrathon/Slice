export interface AssetVerification {
  assetId: string;
  verifierWallet: string;
  verifierNameHash: string; // keccak256(verifier_name)
  publicKeyUsed: string; // hex of public key used for signing
  signature: string; // 64-byte signature as hex
  index: number;
  createdAt: Date;
}

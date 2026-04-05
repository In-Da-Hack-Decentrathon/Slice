export interface PublicKeyRecord {
  publicKeyHash: string;
  publicKey: string; // raw 32-byte Ed25519 key as hex
  ownerWallet: string;
  ownerNameHash: string; // keccak256(owner_name)
  rightGrantedBy: string; // Oracle wallet that authorized this key
  isActive: boolean;
  createdAt: Date;
}

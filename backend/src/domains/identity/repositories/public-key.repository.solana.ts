import { PublicKey } from "@solana/web3.js";
import type { IPublicKeyRepository } from "./public-key.repository";
import type { PublicKeyRecord } from "../entities/public-key-record";
import { getPublicKeyRecordPDA, getUserPDA } from "../../../shared/pda";
import { getIdentityProgram } from "../../../config/programs";
import { getCustodialKeypair } from "../../../shared/custodial-signer";
import { hexFromU8Array } from "../../../shared/hex";

export class SolanaPublicKeyRepository implements IPublicKeyRepository {
  async findByHash(publicKeyHash: string): Promise<PublicKeyRecord | null> {
    try {
      const program = getIdentityProgram();
      const hashBuf = Buffer.from(publicKeyHash.replace(/^0x/, ""), "hex");
      const [pda] = getPublicKeyRecordPDA(hashBuf);
      const account = await program.account.publicKeyRecord.fetch(pda);

      return {
        publicKeyHash,
        publicKey: hexFromU8Array(Array.from(account.publicKey)),
        ownerWallet: account.ownerAddress.toBase58(),
        ownerNameHash: hexFromU8Array(Array.from(account.ownerNameHash)),
        rightGrantedBy: account.rightGrantedBy.toBase58(),
        isActive: account.isActive,
        createdAt: new Date(account.createdAt.toNumber() * 1000),
      };
    } catch {
      return null;
    }
  }

  async save(record: PublicKeyRecord): Promise<void> {
    const program = getIdentityProgram();
    const ownerKeypair = await getCustodialKeypair(record.ownerWallet);
    const ownerPubkey = new PublicKey(record.ownerWallet);

    const pubkeyBytes = Array.from(Buffer.from(record.publicKey.replace(/^0x/, ""), "hex"));
    const nameHashBytes = Array.from(Buffer.from(record.ownerNameHash.replace(/^0x/, ""), "hex"));

    const [recordPDA] = getPublicKeyRecordPDA(Buffer.from(pubkeyBytes));
    const [userPDA] = getUserPDA(ownerPubkey);

    await program.methods
      .addPublicKey(pubkeyBytes as any, nameHashBytes as any)
      .accountsPartial({
        publicKeyRecord: recordPDA,
        user: userPDA,
        owner: ownerPubkey,
        systemProgram: new PublicKey("11111111111111111111111111111111"),
      })
      .signers([ownerKeypair])
      .rpc();
  }

  async deactivate(publicKeyHash: string): Promise<void> {
    const record = await this.findByHash(publicKeyHash);
    if (!record) throw new Error(`PublicKeyRecord not found: ${publicKeyHash}`);

    const program = getIdentityProgram();
    const ownerKeypair = await getCustodialKeypair(record.ownerWallet);

    const pubkeyBytes = Array.from(Buffer.from(record.publicKey.replace(/^0x/, ""), "hex"));
    const hashBuf = Buffer.from(publicKeyHash.replace(/^0x/, ""), "hex");
    const [recordPDA] = getPublicKeyRecordPDA(hashBuf);

    await program.methods
      .revokePublicKey(pubkeyBytes as any)
      .accountsPartial({
        publicKeyRecord: recordPDA,
        authority: ownerKeypair.publicKey,
      })
      .signers([ownerKeypair])
      .rpc();
  }
}

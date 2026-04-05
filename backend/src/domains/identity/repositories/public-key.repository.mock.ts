import type { IPublicKeyRepository } from "./public-key.repository";
import type { PublicKeyRecord } from "../entities/public-key-record";

export class InMemoryPublicKeyRepository implements IPublicKeyRepository {
  private records = new Map<string, PublicKeyRecord>();

  async findByHash(publicKeyHash: string): Promise<PublicKeyRecord | null> {
    return this.records.get(publicKeyHash) ?? null;
  }

  async save(record: PublicKeyRecord): Promise<void> {
    this.records.set(record.publicKeyHash, { ...record });
  }

  async deactivate(publicKeyHash: string): Promise<void> {
    const record = this.records.get(publicKeyHash);
    if (record) {
      record.isActive = false;
    }
  }
}

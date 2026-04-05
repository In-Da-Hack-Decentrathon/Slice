import type { PublicKeyRecord } from "../entities/public-key-record";

export interface IPublicKeyRepository {
  findByHash(publicKeyHash: string): Promise<PublicKeyRecord | null>;
  save(record: PublicKeyRecord): Promise<void>;
  deactivate(publicKeyHash: string): Promise<void>;
}

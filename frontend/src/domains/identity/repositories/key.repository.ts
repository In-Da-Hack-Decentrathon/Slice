import { api } from "@/lib/api/client";
import type { PublicKeyRecord } from "../entities/user";

export interface AddKeyInput {
  ownerWallet: string;
  publicKeyHash: string;
  rightGrantedBy: string;
  publicKey: string;
}

export interface KeyRepository {
  add(data: AddKeyInput): Promise<PublicKeyRecord>;
  getOwner(pubkey: string): Promise<PublicKeyRecord>;
}

export const keyRepository: KeyRepository = {
  async add(data) {
    return api.post("/api/v1/keys/add", data);
  },
  async getOwner(pubkey) {
    return api.get(`/api/v1/keys/${encodeURIComponent(pubkey)}/owner`);
  },
};

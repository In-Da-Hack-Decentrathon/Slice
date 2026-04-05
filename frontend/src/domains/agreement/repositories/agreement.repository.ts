import { api } from "@/lib/api/client";
import type { Agreement, AgreementType, AgreementStatus, AddendumType, Payment } from "../entities/agreement";
import type { PaginatedResponse, PaginationParams } from "@/shared/types";

export interface CreateDealInput {
  agreementId: string;
  agreementType: AgreementType;
  partyA: string;
  partyB?: string;
  assetA?: string;
  assetB?: string;
  paymentA?: Payment;
  paymentB?: Payment;
  expirationTime: string;
}

export interface CreateAddendumInput {
  addendumId: string;
  addendumType: AddendumType;
  paymentA?: Payment;
  paymentB?: Payment;
  expirationTime?: string;
}

export interface AgreementRepository {
  listPaginated(params?: PaginationParams & {
    status?: AgreementStatus;
    type?: AgreementType;
    assetId?: string;
    partyWallet?: string;
  }): Promise<PaginatedResponse<Agreement>>;
  create(data: CreateDealInput): Promise<Agreement>;
  accept(agreementId: string, wallet: string): Promise<Agreement>;
  execute(agreementId: string): Promise<Agreement>;
  getById(agreementId: string): Promise<Agreement>;
  getByParty(wallet: string): Promise<Agreement[]>;
  resolveExpired(): Promise<{ count: number }>;
  createAddendum(parentId: string, data: CreateAddendumInput): Promise<Agreement>;
  getChildren(parentId: string): Promise<Agreement[]>;
}

export const agreementRepository: AgreementRepository = {
  async listPaginated(params) {
    return api.getPaginated("/api/v1/deals", params);
  },
  async create(data) {
    return api.post("/api/v1/deals/create", data);
  },
  async accept(agreementId, wallet) {
    return api.post(`/api/v1/deals/${agreementId}/accept`, { wallet });
  },
  async execute(agreementId) {
    return api.post(`/api/v1/deals/${agreementId}/execute`);
  },
  async getById(agreementId) {
    return api.get(`/api/v1/deals/${agreementId}`);
  },
  async getByParty(wallet) {
    return api.get(`/api/v1/deals/by-party/${encodeURIComponent(wallet)}`);
  },
  async resolveExpired() {
    return api.post("/api/v1/deals/resolve-expired");
  },
  async createAddendum(parentId, data) {
    return api.post(`/api/v1/deals/${parentId}/addendum`, data);
  },
  async getChildren(parentId) {
    return api.get(`/api/v1/deals/${parentId}/children`);
  },
};

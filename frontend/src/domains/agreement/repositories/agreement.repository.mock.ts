import type { AgreementRepository } from "./agreement.repository";
import type { Agreement } from "../entities/agreement";

const noPayment = { amount: "0", mint: null };

const agreementDefaults = {
  parentAgreementId: null,
  addendumType: null,
  isTerminated: false,
  forcedTransferReason: null,
  proposedRecipient: null,
  votingEnd: null,
  minVoters: 0,
  approvalCount: 0,
  rejectionCount: 0,
} as const;

export const mockDeals: Agreement[] = [
  {
    agreementId: "deal-001",
    agreementType: "sale",
    partyA: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
    partyB: "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM",
    assetA: "asset-001",
    assetB: null,
    paymentA: noPayment,
    paymentB: { amount: "5000000000", mint: null },
    expirationTime: "2026-04-28T00:00:00Z",
    status: "proposed",
    ...agreementDefaults,
    createdAt: "2026-03-27T10:00:00Z",
    updatedAt: "2026-03-27T10:00:00Z",
  },
  {
    agreementId: "deal-002",
    agreementType: "barter",
    partyA: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
    partyB: "6f5MvzPmBw9n9dTvX6UWMVHAYPwtPjbjUwKytKRdo1jR",
    assetA: "asset-001",
    assetB: "asset-ext-001",
    paymentA: noPayment,
    paymentB: noPayment,
    expirationTime: "2026-04-15T00:00:00Z",
    status: "accepted_and_locked",
    ...agreementDefaults,
    createdAt: "2026-03-25T14:00:00Z",
    updatedAt: "2026-03-26T09:00:00Z",
  },
  {
    agreementId: "deal-003",
    agreementType: "gift",
    partyA: "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM",
    partyB: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
    assetA: "asset-ext-002",
    assetB: null,
    paymentA: noPayment,
    paymentB: noPayment,
    expirationTime: "2026-05-01T00:00:00Z",
    status: "executed",
    ...agreementDefaults,
    createdAt: "2026-03-20T08:00:00Z",
    updatedAt: "2026-03-21T12:00:00Z",
  },
  {
    agreementId: "deal-004",
    agreementType: "sale",
    partyA: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
    partyB: "6f5MvzPmBw9n9dTvX6UWMVHAYPwtPjbjUwKytKRdo1jR",
    assetA: "asset-002",
    assetB: null,
    paymentA: noPayment,
    paymentB: { amount: "2000000000", mint: null },
    expirationTime: "2026-03-27T00:00:00Z",
    status: "expired_reverted",
    ...agreementDefaults,
    createdAt: "2026-03-22T10:00:00Z",
    updatedAt: "2026-03-27T00:00:01Z",
  },
];

export function createMockAgreementRepository(): AgreementRepository {
  return {
    async listPaginated() {
      return { data: mockDeals, pagination: { total: mockDeals.length, limit: 20, offset: 0, hasMore: false } };
    },
    async create(data) {
      return {
        agreementId: data.agreementId,
        agreementType: data.agreementType,
        partyA: data.partyA,
        partyB: data.partyB ?? null,
        assetA: data.assetA ?? null,
        assetB: data.assetB ?? null,
        paymentA: data.paymentA ?? noPayment,
        paymentB: data.paymentB ?? noPayment,
        expirationTime: data.expirationTime,
        status: "proposed",
        ...agreementDefaults,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    },
    async accept(agreementId, _wallet) {
      const deal = mockDeals.find((d) => d.agreementId === agreementId);
      if (!deal) throw new Error(`Deal not found: ${agreementId}`);
      return { ...deal, status: "accepted_and_locked" as const };
    },
    async execute(agreementId) {
      const deal = mockDeals.find((d) => d.agreementId === agreementId);
      if (!deal) throw new Error(`Deal not found: ${agreementId}`);
      return { ...deal, status: "executed" as const };
    },
    async getById(agreementId) {
      const deal = mockDeals.find((d) => d.agreementId === agreementId);
      if (!deal) throw new Error(`Deal not found: ${agreementId}`);
      return deal;
    },
    async getByParty(wallet) {
      return mockDeals.filter((d) => d.partyA === wallet || d.partyB === wallet);
    },
    async resolveExpired() {
      return { count: 0 };
    },
    async createAddendum(parentId, data) {
      const parent = mockDeals.find((d) => d.agreementId === parentId);
      if (!parent) throw new Error(`Deal not found: ${parentId}`);
      return {
        ...parent,
        agreementId: data.addendumId,
        parentAgreementId: parentId,
        addendumType: data.addendumType,
        status: "proposed" as const,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    },
    async getChildren(parentId) {
      return mockDeals.filter((d) => d.parentAgreementId === parentId);
    },
  };
}

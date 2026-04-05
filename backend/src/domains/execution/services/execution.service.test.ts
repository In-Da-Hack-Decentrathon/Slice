import { describe, test, expect, beforeEach } from "bun:test";
import { ExecutionService } from "./execution.service";
import { InMemoryAgreementRepository } from "../../agreement/repositories/agreement.repository.mock";
import { InMemoryAssetRepository } from "../../asset/repositories/asset.repository.mock";
import { AgreementStatus, AgreementType, AssetStatus, PublicationStatus } from "../../../shared/types";
import { NotFoundError, ValidationError } from "../../../shared/errors";
import type { Agreement, Payment } from "../../agreement/entities/agreement";
import type { Asset } from "../../asset/entities/asset";

const NO_PAYMENT: Payment = { amount: 0n, mint: null };

function makeAsset(assetId: string, owner: string, status = AssetStatus.LockedInContract): Asset {
  return {
    definitionId: assetId,
    assetId,
    description: "Test",
    currentOwner: owner,
    originalOwner: owner,
    status,
    publicationStatus: PublicationStatus.Published,
    verificationCount: 2,
    verificationThreshold: 2,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

function makeAgreement(id: string, opts: {
  status?: AgreementStatus; expirationTime?: Date;
  assetA?: string | null; paymentA?: Payment; paymentB?: Payment;
} = {}): Agreement {
  return {
    agreementId: id, agreementType: AgreementType.DirectTransfer,
    partyA: "partyA", partyB: "partyB",
    assetA: opts.assetA ?? "asset1", assetB: null,
    paymentA: opts.paymentA ?? NO_PAYMENT, paymentB: opts.paymentB ?? NO_PAYMENT,
    expirationTime: opts.expirationTime ?? new Date(Date.now() + 86400000),
    status: opts.status ?? AgreementStatus.AcceptedAndLocked,
    parentAgreementId: null, addendumType: null, isTerminated: false,
    forcedTransferReason: null, proposedRecipient: null,
    votingEnd: null, minVoters: 0, approvalCount: 0, rejectionCount: 0,
    createdAt: new Date(), updatedAt: new Date(),
  };
}

describe("ExecutionService", () => {
  let service: ExecutionService;
  let agreementRepo: InMemoryAgreementRepository;
  let assetRepo: InMemoryAssetRepository;

  beforeEach(() => {
    agreementRepo = new InMemoryAgreementRepository();
    assetRepo = new InMemoryAssetRepository();
    service = new ExecutionService(agreementRepo, assetRepo);
  });

  describe("executeAgreement", () => {
    test("executes and transfers asset", async () => {
      await assetRepo.save(makeAsset("asset1", "partyA"));
      await agreementRepo.save(makeAgreement("deal1"));
      const result = await service.executeAgreement("deal1");
      expect(result.status).toBe(AgreementStatus.Executed);
      const asset = await assetRepo.findById("asset1");
      expect(asset!.currentOwner).toBe("partyB");
    });

    test("executes payment-only agreement", async () => {
      await agreementRepo.save(makeAgreement("d2", { assetA: null, paymentA: { amount: 1_000_000_000n, mint: null } }));
      const result = await service.executeAgreement("d2");
      expect(result.status).toBe(AgreementStatus.Executed);
    });

    test("throws if not AcceptedAndLocked", async () => {
      await agreementRepo.save(makeAgreement("d1", { status: AgreementStatus.Proposed }));
      expect(service.executeAgreement("d1")).rejects.toBeInstanceOf(ValidationError);
    });

    test("throws for unknown agreement", async () => {
      expect(service.executeAgreement("unknown")).rejects.toBeInstanceOf(NotFoundError);
    });
  });

  describe("resolveExpired", () => {
    test("resolves expired and returns assets", async () => {
      await assetRepo.save(makeAsset("asset1", "partyA"));
      await agreementRepo.save(makeAgreement("d1", { expirationTime: new Date(Date.now() - 1000) }));
      const resolved = await service.resolveExpired();
      expect(resolved).toHaveLength(1);
      expect(resolved[0].status).toBe(AgreementStatus.ExpiredReverted);
      const asset = await assetRepo.findById("asset1");
      expect(asset!.status).toBe(AssetStatus.Verified);
    });

    test("resolves expired payment-only", async () => {
      await agreementRepo.save(makeAgreement("d2", { assetA: null, paymentA: { amount: 500n, mint: null }, expirationTime: new Date(Date.now() - 1000) }));
      const resolved = await service.resolveExpired();
      expect(resolved).toHaveLength(1);
    });

    test("does not resolve non-expired", async () => {
      await assetRepo.save(makeAsset("asset1", "partyA"));
      await agreementRepo.save(makeAgreement("d1"));
      expect(await service.resolveExpired()).toHaveLength(0);
    });
  });
});

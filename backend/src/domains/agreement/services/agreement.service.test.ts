import { describe, test, expect, beforeEach } from "bun:test";
import { AgreementService } from "./agreement.service";
import { InMemoryAgreementRepository } from "../repositories/agreement.repository.mock";
import { InMemoryAgreementVoteRepository } from "../repositories/agreement-vote.repository.mock";
import { InMemoryAssetRepository } from "../../asset/repositories/asset.repository.mock";
import {
  AgreementStatus, AgreementType, AssetStatus,
  AddendumType, ForcedTransferReason, PublicationStatus,
} from "../../../shared/types";
import { NotFoundError, ValidationError, UnauthorizedError } from "../../../shared/errors";
import type { Asset } from "../../asset/entities/asset";
import type { Payment } from "../entities/agreement";

const NO_PAYMENT: Payment = { amount: 0n, mint: null };

function makeVerifiedAsset(assetId: string, owner: string): Asset {
  return {
    definitionId: assetId,
    assetId,
    description: "Test",
    currentOwner: owner,
    originalOwner: owner,
    status: AssetStatus.Verified,
    publicationStatus: PublicationStatus.Published,
    verificationCount: 2,
    verificationThreshold: 2,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

describe("AgreementService", () => {
  let service: AgreementService;
  let agreementRepo: InMemoryAgreementRepository;
  let assetRepo: InMemoryAssetRepository;
  let voteRepo: InMemoryAgreementVoteRepository;

  beforeEach(() => {
    agreementRepo = new InMemoryAgreementRepository();
    assetRepo = new InMemoryAssetRepository();
    voteRepo = new InMemoryAgreementVoteRepository();
    service = new AgreementService(agreementRepo, assetRepo, voteRepo);
  });

  // ─── Standard Agreements ──────────────────────────────────────────────

  describe("createAgreement", () => {
    test("creates agreement with verified asset", async () => {
      await assetRepo.save(makeVerifiedAsset("asset1", "partyA"));
      const agreement = await service.createAgreement({
        agreementId: "deal1", agreementType: AgreementType.Sale,
        partyA: "partyA", partyB: "partyB", assetA: "asset1", assetB: null,
        paymentA: NO_PAYMENT, paymentB: { amount: 1000n, mint: null },
        expirationTime: new Date(Date.now() + 86400000),
      });
      expect(agreement.status).toBe(AgreementStatus.Proposed);
      expect(agreement.parentAgreementId).toBeNull();
      expect(agreement.isTerminated).toBe(false);
    });

    test("throws if DirectTransfer has no assetA", async () => {
      expect(service.createAgreement({
        agreementId: "d1", agreementType: AgreementType.DirectTransfer,
        partyA: "a", partyB: "b", assetA: null, assetB: null,
        paymentA: NO_PAYMENT, paymentB: NO_PAYMENT,
        expirationTime: new Date(Date.now() + 86400000),
      })).rejects.toThrow("requires assetA");
    });

    test("throws if asset not verified", async () => {
      const pending = makeVerifiedAsset("a1", "p");
      pending.status = AssetStatus.PendingVerification;
      await assetRepo.save(pending);
      expect(service.createAgreement({
        agreementId: "d1", agreementType: AgreementType.Sale,
        partyA: "p", partyB: "b", assetA: "a1", assetB: null,
        paymentA: NO_PAYMENT, paymentB: NO_PAYMENT,
        expirationTime: new Date(Date.now() + 86400000),
      })).rejects.toBeInstanceOf(ValidationError);
    });
  });

  describe("acceptAgreement", () => {
    test("changes status to AcceptedAndLocked", async () => {
      await assetRepo.save(makeVerifiedAsset("a1", "pA"));
      await service.createAgreement({
        agreementId: "d1", agreementType: AgreementType.DirectTransfer,
        partyA: "pA", partyB: "pB", assetA: "a1", assetB: null,
        paymentA: NO_PAYMENT, paymentB: NO_PAYMENT,
        expirationTime: new Date(Date.now() + 86400000),
      });
      const updated = await service.acceptAgreement("d1", "pB");
      expect(updated.status).toBe(AgreementStatus.AcceptedAndLocked);
    });

    test("throws if not partyB", async () => {
      await assetRepo.save(makeVerifiedAsset("a1", "pA"));
      await service.createAgreement({
        agreementId: "d1", agreementType: AgreementType.DirectTransfer,
        partyA: "pA", partyB: "pB", assetA: "a1", assetB: null,
        paymentA: NO_PAYMENT, paymentB: NO_PAYMENT,
        expirationTime: new Date(Date.now() + 86400000),
      });
      expect(service.acceptAgreement("d1", "stranger")).rejects.toBeInstanceOf(ValidationError);
    });
  });

  // ─── Addenda ──────────────────────────────────────────────────────────

  describe("createAddendum", () => {
    test("creates modification addendum on executed agreement", async () => {
      await assetRepo.save(makeVerifiedAsset("a1", "pA"));
      await service.createAgreement({
        agreementId: "root", agreementType: AgreementType.Sale,
        partyA: "pA", partyB: "pB", assetA: "a1", assetB: null,
        paymentA: NO_PAYMENT, paymentB: { amount: 100n, mint: null },
        expirationTime: new Date(Date.now() + 86400000),
      });
      await service.acceptAgreement("root", "pB");
      await agreementRepo.updateStatus("root", AgreementStatus.Executed);

      const addendum = await service.createAddendum("root", "add1", AddendumType.Modification, {
        paymentB: { amount: 150n, mint: null },
      });
      expect(addendum.parentAgreementId).toBe("root");
      expect(addendum.addendumType).toBe(AddendumType.Modification);
      expect(addendum.paymentB.amount).toBe(150n);
    });

    test("termination addendum blocks further children", async () => {
      await assetRepo.save(makeVerifiedAsset("a1", "pA"));
      await service.createAgreement({
        agreementId: "root", agreementType: AgreementType.Sale,
        partyA: "pA", partyB: "pB", assetA: "a1", assetB: null,
        paymentA: NO_PAYMENT, paymentB: { amount: 100n, mint: null },
        expirationTime: new Date(Date.now() + 86400000),
      });
      await service.acceptAgreement("root", "pB");
      await agreementRepo.updateStatus("root", AgreementStatus.Executed);

      await service.createAddendum("root", "term1", AddendumType.Termination, {});
      expect(
        service.createAddendum("root", "add2", AddendumType.Modification, {}),
      ).rejects.toBeInstanceOf(ValidationError);
    });

    test("throws if parent not executed/locked", async () => {
      await assetRepo.save(makeVerifiedAsset("a1", "pA"));
      await service.createAgreement({
        agreementId: "root", agreementType: AgreementType.DirectTransfer,
        partyA: "pA", partyB: "pB", assetA: "a1", assetB: null,
        paymentA: NO_PAYMENT, paymentB: NO_PAYMENT,
        expirationTime: new Date(Date.now() + 86400000),
      });
      // Parent is still Proposed
      expect(
        service.createAddendum("root", "add1", AddendumType.Modification, {}),
      ).rejects.toBeInstanceOf(ValidationError);
    });
  });

  describe("getChildren", () => {
    test("returns child addenda", async () => {
      await assetRepo.save(makeVerifiedAsset("a1", "pA"));
      await service.createAgreement({
        agreementId: "root", agreementType: AgreementType.Sale,
        partyA: "pA", partyB: "pB", assetA: "a1", assetB: null,
        paymentA: NO_PAYMENT, paymentB: { amount: 100n, mint: null },
        expirationTime: new Date(Date.now() + 86400000),
      });
      await service.acceptAgreement("root", "pB");
      await agreementRepo.updateStatus("root", AgreementStatus.Executed);

      await service.createAddendum("root", "add1", AddendumType.Modification, {});
      await service.createAddendum("root", "add2", AddendumType.Termination, {});

      const children = await service.getChildren("root");
      expect(children).toHaveLength(2);
    });
  });

  // ─── Forced Transfer & Voting ─────────────────────────────────────────

  describe("initiateForcedTransfer", () => {
    test("creates forced transfer with voting", async () => {
      await assetRepo.save(makeVerifiedAsset("a1", "owner"));
      const ft = await service.initiateForcedTransfer(
        "ft1", "a1", "recipient", ForcedTransferReason.Incapacitation, 3, 30,
      );
      expect(ft.agreementType).toBe(AgreementType.ForcedTransfer);
      expect(ft.status).toBe(AgreementStatus.VotingInProgress);
      expect(ft.forcedTransferReason).toBe(ForcedTransferReason.Incapacitation);
      expect(ft.minVoters).toBe(3);
      expect(ft.votingEnd).toBeTruthy();
    });

    test("throws if asset already locked", async () => {
      const locked = makeVerifiedAsset("a1", "owner");
      locked.status = AssetStatus.LockedInContract;
      await assetRepo.save(locked);
      expect(
        service.initiateForcedTransfer("ft1", "a1", "r", ForcedTransferReason.CourtOrder, 3, 30),
      ).rejects.toBeInstanceOf(ValidationError);
    });
  });

  describe("castVote", () => {
    test("records vote and updates counts", async () => {
      await assetRepo.save(makeVerifiedAsset("a1", "owner"));
      await service.initiateForcedTransfer("ft1", "a1", "r", ForcedTransferReason.CourtOrder, 3, 30);

      const vote = await service.castVote("ft1", "v1", true);
      expect(vote.approve).toBe(true);

      const agreement = await service.getAgreement("ft1");
      expect(agreement.approvalCount).toBe(1);
    });

    test("throws if already voted", async () => {
      await assetRepo.save(makeVerifiedAsset("a1", "owner"));
      await service.initiateForcedTransfer("ft1", "a1", "r", ForcedTransferReason.CourtOrder, 3, 30);
      await service.castVote("ft1", "v1", true);
      expect(service.castVote("ft1", "v1", false)).rejects.toBeInstanceOf(ValidationError);
    });
  });

  describe("vetoTransfer", () => {
    test("owner vetoes Incapacitation transfer", async () => {
      await assetRepo.save(makeVerifiedAsset("a1", "owner"));
      await service.initiateForcedTransfer("ft1", "a1", "r", ForcedTransferReason.Incapacitation, 3, 30);

      const result = await service.vetoTransfer("ft1", "owner");
      expect(result.status).toBe(AgreementStatus.Vetoed);

      const asset = await assetRepo.findById("a1");
      expect(asset!.status).toBe(AssetStatus.Verified);
    });

    test("cannot veto CourtOrder", async () => {
      await assetRepo.save(makeVerifiedAsset("a1", "owner"));
      await service.initiateForcedTransfer("ft1", "a1", "r", ForcedTransferReason.CourtOrder, 3, 30);

      expect(service.vetoTransfer("ft1", "owner")).rejects.toBeInstanceOf(ValidationError);
    });

    test("only owner can veto", async () => {
      await assetRepo.save(makeVerifiedAsset("a1", "owner"));
      await service.initiateForcedTransfer("ft1", "a1", "r", ForcedTransferReason.Incapacitation, 3, 30);

      expect(service.vetoTransfer("ft1", "stranger")).rejects.toBeInstanceOf(UnauthorizedError);
    });
  });

  describe("resolveVoting", () => {
    test("approves transfer when majority votes yes", async () => {
      await assetRepo.save(makeVerifiedAsset("a1", "owner"));
      await service.initiateForcedTransfer("ft1", "a1", "recipient", ForcedTransferReason.CourtOrder, 3, 30);

      await service.castVote("ft1", "v1", true);
      await service.castVote("ft1", "v2", true);
      await service.castVote("ft1", "v3", false);

      const result = await service.resolveVoting("ft1");
      expect(result.status).toBe(AgreementStatus.Executed);

      const asset = await assetRepo.findById("a1");
      expect(asset!.currentOwner).toBe("recipient");
    });

    test("reverts when majority rejects", async () => {
      await assetRepo.save(makeVerifiedAsset("a1", "owner"));
      await service.initiateForcedTransfer("ft1", "a1", "r", ForcedTransferReason.CourtOrder, 3, 30);

      await service.castVote("ft1", "v1", false);
      await service.castVote("ft1", "v2", false);
      await service.castVote("ft1", "v3", true);

      const result = await service.resolveVoting("ft1");
      expect(result.status).toBe(AgreementStatus.ExpiredReverted);

      const asset = await assetRepo.findById("a1");
      expect(asset!.status).toBe(AssetStatus.Verified);
    });

    test("throws if not enough voters", async () => {
      await assetRepo.save(makeVerifiedAsset("a1", "owner"));
      await service.initiateForcedTransfer("ft1", "a1", "r", ForcedTransferReason.CourtOrder, 3, 30);

      await service.castVote("ft1", "v1", true);
      expect(service.resolveVoting("ft1")).rejects.toBeInstanceOf(ValidationError);
    });
  });

  describe("getVotes", () => {
    test("returns all votes for agreement", async () => {
      await assetRepo.save(makeVerifiedAsset("a1", "owner"));
      await service.initiateForcedTransfer("ft1", "a1", "r", ForcedTransferReason.CourtOrder, 3, 30);
      await service.castVote("ft1", "v1", true);
      await service.castVote("ft1", "v2", false);

      const votes = await service.getVotes("ft1");
      expect(votes).toHaveLength(2);
    });
  });
});

import { describe, test, expect } from "bun:test";
import { validateAgreementTypeConsistency } from "./agreement-type.validator";
import { AgreementType } from "../../../shared/types";
import { ValidationError } from "../../../shared/errors";
import type { CreateAgreementInput } from "../services/agreement.service";
import type { Payment } from "../entities/agreement";

const NO_PAYMENT: Payment = { amount: 0n, mint: null };
const SOME_PAYMENT: Payment = { amount: 1000n, mint: null };

function makeInput(overrides: Partial<CreateAgreementInput>): CreateAgreementInput {
  return {
    agreementId: "test-id",
    agreementType: AgreementType.DirectTransfer,
    partyA: "walletA",
    partyB: "walletB",
    assetA: null,
    assetB: null,
    paymentA: NO_PAYMENT,
    paymentB: NO_PAYMENT,
    expirationTime: new Date(Date.now() + 86400000),
    ...overrides,
  };
}

describe("validateAgreementTypeConsistency", () => {
  // ─── DirectTransfer ───────────────────────────────────────────────────

  describe("DirectTransfer", () => {
    test("valid: assetA only", () => {
      expect(() =>
        validateAgreementTypeConsistency(
          makeInput({ agreementType: AgreementType.DirectTransfer, assetA: "a1" }),
        ),
      ).not.toThrow();
    });

    test("rejects missing assetA", () => {
      expect(() =>
        validateAgreementTypeConsistency(
          makeInput({ agreementType: AgreementType.DirectTransfer }),
        ),
      ).toThrow(ValidationError);
    });

    test("rejects assetB", () => {
      expect(() =>
        validateAgreementTypeConsistency(
          makeInput({ agreementType: AgreementType.DirectTransfer, assetA: "a1", assetB: "a2" }),
        ),
      ).toThrow(ValidationError);
    });

    test("rejects paymentA", () => {
      expect(() =>
        validateAgreementTypeConsistency(
          makeInput({ agreementType: AgreementType.DirectTransfer, assetA: "a1", paymentA: SOME_PAYMENT }),
        ),
      ).toThrow(ValidationError);
    });

    test("rejects paymentB", () => {
      expect(() =>
        validateAgreementTypeConsistency(
          makeInput({ agreementType: AgreementType.DirectTransfer, assetA: "a1", paymentB: SOME_PAYMENT }),
        ),
      ).toThrow(ValidationError);
    });
  });

  // ─── Gift ─────────────────────────────────────────────────────────────

  describe("Gift", () => {
    test("valid: assetA only", () => {
      expect(() =>
        validateAgreementTypeConsistency(
          makeInput({ agreementType: AgreementType.Gift, assetA: "a1" }),
        ),
      ).not.toThrow();
    });

    test("rejects missing assetA", () => {
      expect(() =>
        validateAgreementTypeConsistency(
          makeInput({ agreementType: AgreementType.Gift }),
        ),
      ).toThrow(ValidationError);
    });

    test("rejects assetB", () => {
      expect(() =>
        validateAgreementTypeConsistency(
          makeInput({ agreementType: AgreementType.Gift, assetA: "a1", assetB: "a2" }),
        ),
      ).toThrow(ValidationError);
    });

    test("rejects payments", () => {
      expect(() =>
        validateAgreementTypeConsistency(
          makeInput({ agreementType: AgreementType.Gift, assetA: "a1", paymentB: SOME_PAYMENT }),
        ),
      ).toThrow(ValidationError);
    });
  });

  // ─── Barter ───────────────────────────────────────────────────────────

  describe("Barter", () => {
    test("valid: assetA + assetB, no payments", () => {
      expect(() =>
        validateAgreementTypeConsistency(
          makeInput({ agreementType: AgreementType.Barter, assetA: "a1", assetB: "a2" }),
        ),
      ).not.toThrow();
    });

    test("rejects missing assetA", () => {
      expect(() =>
        validateAgreementTypeConsistency(
          makeInput({ agreementType: AgreementType.Barter, assetB: "a2" }),
        ),
      ).toThrow(ValidationError);
    });

    test("rejects missing assetB", () => {
      expect(() =>
        validateAgreementTypeConsistency(
          makeInput({ agreementType: AgreementType.Barter, assetA: "a1" }),
        ),
      ).toThrow(ValidationError);
    });

    test("rejects paymentA", () => {
      expect(() =>
        validateAgreementTypeConsistency(
          makeInput({ agreementType: AgreementType.Barter, assetA: "a1", assetB: "a2", paymentA: SOME_PAYMENT }),
        ),
      ).toThrow(ValidationError);
    });

    test("rejects paymentB", () => {
      expect(() =>
        validateAgreementTypeConsistency(
          makeInput({ agreementType: AgreementType.Barter, assetA: "a1", assetB: "a2", paymentB: SOME_PAYMENT }),
        ),
      ).toThrow(ValidationError);
    });
  });

  // ─── Sale ─────────────────────────────────────────────────────────────

  describe("Sale", () => {
    test("valid: assetA + paymentB > 0", () => {
      expect(() =>
        validateAgreementTypeConsistency(
          makeInput({ agreementType: AgreementType.Sale, assetA: "a1", paymentB: SOME_PAYMENT }),
        ),
      ).not.toThrow();
    });

    test("rejects missing assetA", () => {
      expect(() =>
        validateAgreementTypeConsistency(
          makeInput({ agreementType: AgreementType.Sale, paymentB: SOME_PAYMENT }),
        ),
      ).toThrow(ValidationError);
    });

    test("rejects assetB", () => {
      expect(() =>
        validateAgreementTypeConsistency(
          makeInput({ agreementType: AgreementType.Sale, assetA: "a1", assetB: "a2", paymentB: SOME_PAYMENT }),
        ),
      ).toThrow(ValidationError);
    });

    test("rejects paymentB = 0", () => {
      expect(() =>
        validateAgreementTypeConsistency(
          makeInput({ agreementType: AgreementType.Sale, assetA: "a1" }),
        ),
      ).toThrow(ValidationError);
    });

    test("rejects paymentA > 0", () => {
      expect(() =>
        validateAgreementTypeConsistency(
          makeInput({ agreementType: AgreementType.Sale, assetA: "a1", paymentA: SOME_PAYMENT, paymentB: SOME_PAYMENT }),
        ),
      ).toThrow(ValidationError);
    });
  });

  // ─── TemporaryExchange ────────────────────────────────────────────────

  describe("TemporaryExchange", () => {
    test("valid: assetA + assetB, no payments", () => {
      expect(() =>
        validateAgreementTypeConsistency(
          makeInput({ agreementType: AgreementType.TemporaryExchange, assetA: "a1", assetB: "a2" }),
        ),
      ).not.toThrow();
    });

    test("valid: assetA + assetB + payments", () => {
      expect(() =>
        validateAgreementTypeConsistency(
          makeInput({
            agreementType: AgreementType.TemporaryExchange,
            assetA: "a1", assetB: "a2",
            paymentA: SOME_PAYMENT, paymentB: SOME_PAYMENT,
          }),
        ),
      ).not.toThrow();
    });

    test("rejects missing assetA", () => {
      expect(() =>
        validateAgreementTypeConsistency(
          makeInput({ agreementType: AgreementType.TemporaryExchange, assetB: "a2" }),
        ),
      ).toThrow(ValidationError);
    });

    test("rejects missing assetB", () => {
      expect(() =>
        validateAgreementTypeConsistency(
          makeInput({ agreementType: AgreementType.TemporaryExchange, assetA: "a1" }),
        ),
      ).toThrow(ValidationError);
    });
  });

  // ─── BarterWithSurcharge ──────────────────────────────────────────────

  describe("BarterWithSurcharge", () => {
    test("valid: assets + paymentA", () => {
      expect(() =>
        validateAgreementTypeConsistency(
          makeInput({
            agreementType: AgreementType.BarterWithSurcharge,
            assetA: "a1", assetB: "a2", paymentA: SOME_PAYMENT,
          }),
        ),
      ).not.toThrow();
    });

    test("valid: assets + paymentB", () => {
      expect(() =>
        validateAgreementTypeConsistency(
          makeInput({
            agreementType: AgreementType.BarterWithSurcharge,
            assetA: "a1", assetB: "a2", paymentB: SOME_PAYMENT,
          }),
        ),
      ).not.toThrow();
    });

    test("valid: assets + both payments", () => {
      expect(() =>
        validateAgreementTypeConsistency(
          makeInput({
            agreementType: AgreementType.BarterWithSurcharge,
            assetA: "a1", assetB: "a2",
            paymentA: SOME_PAYMENT, paymentB: SOME_PAYMENT,
          }),
        ),
      ).not.toThrow();
    });

    test("rejects missing assetA", () => {
      expect(() =>
        validateAgreementTypeConsistency(
          makeInput({
            agreementType: AgreementType.BarterWithSurcharge,
            assetB: "a2", paymentA: SOME_PAYMENT,
          }),
        ),
      ).toThrow(ValidationError);
    });

    test("rejects missing assetB", () => {
      expect(() =>
        validateAgreementTypeConsistency(
          makeInput({
            agreementType: AgreementType.BarterWithSurcharge,
            assetA: "a1", paymentA: SOME_PAYMENT,
          }),
        ),
      ).toThrow(ValidationError);
    });

    test("rejects no payments", () => {
      expect(() =>
        validateAgreementTypeConsistency(
          makeInput({
            agreementType: AgreementType.BarterWithSurcharge,
            assetA: "a1", assetB: "a2",
          }),
        ),
      ).toThrow(ValidationError);
    });
  });

  // ─── ForcedTransfer ───────────────────────────────────────────────────

  describe("ForcedTransfer", () => {
    test("rejects — must use initiateForcedTransfer()", () => {
      expect(() =>
        validateAgreementTypeConsistency(
          makeInput({ agreementType: AgreementType.ForcedTransfer, assetA: "a1" }),
        ),
      ).toThrow(ValidationError);
    });
  });
});

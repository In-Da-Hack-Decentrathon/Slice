import { AgreementType } from "../../../shared/types";
import { ValidationError } from "../../../shared/errors";
import type { CreateAgreementInput } from "../services/agreement.service";
import type { Payment } from "../entities/agreement";

function hasAsset(id: string | null): boolean {
  return id !== null;
}

function hasPayment(p: Payment): boolean {
  return p.amount > 0n;
}

/**
 * Validates that CreateAgreementInput fields conform to the blockchain-defined
 * rules for the given agreement type (architecture.md §11).
 *
 * Pure function — no side effects. Throws ValidationError on constraint violation.
 */
export function validateAgreementTypeConsistency(input: CreateAgreementInput): void {
  const { agreementType, assetA, assetB, paymentA, paymentB } = input;

  switch (agreementType) {
    case AgreementType.DirectTransfer:
    case AgreementType.Gift: {
      if (!hasAsset(assetA)) throw new ValidationError(`${agreementType} requires assetA`);
      if (hasAsset(assetB)) throw new ValidationError(`${agreementType} forbids assetB`);
      if (hasPayment(paymentA)) throw new ValidationError(`${agreementType} forbids paymentA`);
      if (hasPayment(paymentB)) throw new ValidationError(`${agreementType} forbids paymentB`);
      break;
    }

    case AgreementType.Barter: {
      if (!hasAsset(assetA)) throw new ValidationError("Barter requires assetA");
      if (!hasAsset(assetB)) throw new ValidationError("Barter requires assetB");
      if (hasPayment(paymentA)) throw new ValidationError("Barter forbids paymentA");
      if (hasPayment(paymentB)) throw new ValidationError("Barter forbids paymentB");
      break;
    }

    case AgreementType.Sale: {
      if (!hasAsset(assetA)) throw new ValidationError("Sale requires assetA");
      if (hasAsset(assetB)) throw new ValidationError("Sale forbids assetB");
      if (hasPayment(paymentA)) throw new ValidationError("Sale forbids paymentA");
      if (!hasPayment(paymentB)) throw new ValidationError("Sale requires paymentB > 0");
      break;
    }

    case AgreementType.TemporaryExchange: {
      if (!hasAsset(assetA)) throw new ValidationError("TemporaryExchange requires assetA");
      if (!hasAsset(assetB)) throw new ValidationError("TemporaryExchange requires assetB");
      // payments are optional
      break;
    }

    case AgreementType.BarterWithSurcharge: {
      if (!hasAsset(assetA)) throw new ValidationError("BarterWithSurcharge requires assetA");
      if (!hasAsset(assetB)) throw new ValidationError("BarterWithSurcharge requires assetB");
      if (!hasPayment(paymentA) && !hasPayment(paymentB)) {
        throw new ValidationError("BarterWithSurcharge requires at least one payment > 0");
      }
      break;
    }

    case AgreementType.ForcedTransfer: {
      throw new ValidationError(
        "ForcedTransfer cannot be created via createAgreement — use initiateForcedTransfer()",
      );
    }

    default: {
      const _exhaustive: never = agreementType;
      throw new ValidationError(`Unknown agreement type: ${_exhaustive}`);
    }
  }
}

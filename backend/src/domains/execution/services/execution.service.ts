import type { IAgreementRepository } from "../../agreement/repositories/agreement.repository";
import type { IAssetRepository } from "../../asset/repositories/asset.repository";
import type { Agreement } from "../../agreement/entities/agreement";
import { AgreementStatus, AssetStatus } from "../../../shared/types";
import { NotFoundError, ValidationError } from "../../../shared/errors";

export class ExecutionService {
  constructor(
    private agreementRepo: IAgreementRepository,
    private assetRepo: IAssetRepository,
  ) {}

  async executeAgreement(agreementId: string): Promise<Agreement> {
    const agreement = await this.agreementRepo.findById(agreementId);
    if (!agreement) {
      throw new NotFoundError("Agreement", agreementId);
    }

    if (agreement.status !== AgreementStatus.AcceptedAndLocked) {
      throw new ValidationError(
        `Agreement must be AcceptedAndLocked to execute (current: ${agreement.status})`,
      );
    }

    // Transfer asset A to partyB (if exists)
    if (agreement.assetA) {
      const assetA = await this.assetRepo.findById(agreement.assetA);
      if (assetA && agreement.partyB) {
        assetA.currentOwner = agreement.partyB;
        await this.assetRepo.save(assetA);
      }
    }

    // Transfer asset B to partyA (if exchange with assets)
    if (agreement.assetB) {
      const assetB = await this.assetRepo.findById(agreement.assetB);
      if (assetB) {
        assetB.currentOwner = agreement.partyA;
        await this.assetRepo.save(assetB);
      }
    }

    // Token payments (SOL/SPL) are handled on-chain via CPI
    // Backend only tracks the agreement status change

    await this.agreementRepo.updateStatus(agreementId, AgreementStatus.Executed);
    return { ...agreement, status: AgreementStatus.Executed };
  }

  async resolveExpired(): Promise<Agreement[]> {
    const locked = await this.agreementRepo.findByStatus(AgreementStatus.AcceptedAndLocked);
    const now = Date.now();
    const resolved: Agreement[] = [];

    for (const agreement of locked) {
      if (agreement.expirationTime.getTime() < now) {
        // Return asset A to original owner
        if (agreement.assetA) {
          const assetA = await this.assetRepo.findById(agreement.assetA);
          if (assetA) {
            assetA.currentOwner = assetA.originalOwner;
            assetA.status = AssetStatus.Verified;
            await this.assetRepo.save(assetA);
          }
        }

        // Return asset B to original owner
        if (agreement.assetB) {
          const assetB = await this.assetRepo.findById(agreement.assetB);
          if (assetB) {
            assetB.currentOwner = assetB.originalOwner;
            assetB.status = AssetStatus.Verified;
            await this.assetRepo.save(assetB);
          }
        }

        // Token refunds are handled on-chain

        await this.agreementRepo.updateStatus(agreement.agreementId, AgreementStatus.ExpiredReverted);
        resolved.push({ ...agreement, status: AgreementStatus.ExpiredReverted });
      }
    }

    return resolved;
  }
}

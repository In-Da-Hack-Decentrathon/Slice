import type { IAgreementRepository, AgreementListFilter } from "../repositories/agreement.repository";
import type { IAgreementVoteRepository } from "../repositories/agreement-vote.repository";
import type { IAssetRepository } from "../../asset/repositories/asset.repository";
import type { Agreement, Payment } from "../entities/agreement";
import type { AgreementVote } from "../entities/agreement-vote";
import {
  AgreementStatus, AgreementType, AssetStatus,
  AddendumType, ForcedTransferReason,
} from "../../../shared/types";
import { NotFoundError, ValidationError, UnauthorizedError } from "../../../shared/errors";
import { validateAgreementTypeConsistency } from "../validators/agreement-type.validator";
import type { PaginationParams, PaginatedResult } from "../../../shared/pagination";

const VOTE_EXTENSION_DAYS = 7;
const APPROVAL_THRESHOLD = 0.51;
const NO_PAYMENT: Payment = { amount: 0n, mint: null };

export interface CreateAgreementInput {
  agreementId: string;
  agreementType: AgreementType;
  partyA: string;
  partyB: string | null;
  assetA: string | null;
  assetB: string | null;
  paymentA: Payment;
  paymentB: Payment;
  expirationTime: Date;
}

export class AgreementService {
  constructor(
    private agreementRepo: IAgreementRepository,
    private assetRepo: IAssetRepository,
    private voteRepo: IAgreementVoteRepository,
  ) {}

  // ─── Standard Agreements ──────────────────────────────────────────────

  async createAgreement(input: CreateAgreementInput): Promise<Agreement> {
    validateAgreementTypeConsistency(input);

    if (input.assetA) {
      const assetA = await this.assetRepo.findById(input.assetA);
      if (!assetA) throw new NotFoundError("Asset", input.assetA);
      if (assetA.status !== AssetStatus.Verified)
        throw new ValidationError(`Asset ${input.assetA} is not verified (status: ${assetA.status})`);
    }

    if (input.assetB) {
      const assetB = await this.assetRepo.findById(input.assetB);
      if (!assetB) throw new NotFoundError("Asset", input.assetB);
      if (assetB.status !== AssetStatus.Verified)
        throw new ValidationError(`Asset ${input.assetB} is not verified (status: ${assetB.status})`);
    }

    const now = new Date();
    const agreement: Agreement = {
      agreementId: input.agreementId,
      agreementType: input.agreementType,
      partyA: input.partyA,
      partyB: input.partyB,
      assetA: input.assetA,
      assetB: input.assetB,
      paymentA: input.paymentA,
      paymentB: input.paymentB,
      expirationTime: input.expirationTime,
      status: AgreementStatus.Proposed,
      parentAgreementId: null,
      addendumType: null,
      isTerminated: false,
      forcedTransferReason: null,
      proposedRecipient: null,
      votingEnd: null,
      minVoters: 0,
      approvalCount: 0,
      rejectionCount: 0,
      createdAt: now,
      updatedAt: now,
    };

    await this.agreementRepo.save(agreement);
    if (input.assetA) await this.assetRepo.updateStatus(input.assetA, AssetStatus.LockedInContract);
    if (input.assetB) await this.assetRepo.updateStatus(input.assetB, AssetStatus.LockedInContract);

    return agreement;
  }

  async acceptAgreement(agreementId: string, acceptingParty: string): Promise<Agreement> {
    const agreement = await this.getAgreement(agreementId);
    if (agreement.partyB && agreement.partyB !== acceptingParty)
      throw new ValidationError("Only partyB can accept this agreement");
    if (agreement.status !== AgreementStatus.Proposed)
      throw new ValidationError(`Agreement is not in PROPOSED status (status: ${agreement.status})`);

    await this.agreementRepo.updateStatus(agreementId, AgreementStatus.AcceptedAndLocked);
    if (!agreement.partyB) await this.agreementRepo.updatePartyB(agreementId, acceptingParty);

    return { ...agreement, status: AgreementStatus.AcceptedAndLocked, partyB: acceptingParty };
  }

  async getAgreement(agreementId: string): Promise<Agreement> {
    const agreement = await this.agreementRepo.findById(agreementId);
    if (!agreement) throw new NotFoundError("Agreement", agreementId);
    return agreement;
  }

  async getAgreementsByParty(wallet: string): Promise<Agreement[]> {
    return this.agreementRepo.findByParty(wallet);
  }

  async getAgreementsByStatus(status: AgreementStatus): Promise<Agreement[]> {
    return this.agreementRepo.findByStatus(status);
  }

  async listAgreements(filter?: AgreementListFilter, pagination?: PaginationParams): Promise<PaginatedResult<Agreement>> {
    const defaultPag = pagination ?? { limit: 100, offset: 0, sortOrder: "desc" as const };
    const { agreements, total } = await this.agreementRepo.findAll(filter, defaultPag);
    return {
      items: agreements,
      total,
      limit: defaultPag.limit,
      offset: defaultPag.offset,
      hasMore: defaultPag.offset + defaultPag.limit < total,
    };
  }

  // ─── Addenda (Parent-Child) ───────────────────────────────────────────

  async createAddendum(
    parentId: string,
    addendumId: string,
    addendumType: AddendumType,
    changes: Partial<Pick<Agreement, "paymentA" | "paymentB" | "expirationTime">>,
  ): Promise<Agreement> {
    const parent = await this.getAgreement(parentId);

    if (parent.isTerminated) {
      throw new ValidationError("Cannot create addendum on terminated agreement");
    }
    if (parent.status !== AgreementStatus.Executed && parent.status !== AgreementStatus.AcceptedAndLocked) {
      throw new ValidationError(`Parent must be Executed or AcceptedAndLocked (status: ${parent.status})`);
    }

    const now = new Date();
    const addendum: Agreement = {
      agreementId: addendumId,
      agreementType: parent.agreementType,
      partyA: parent.partyA,
      partyB: parent.partyB,
      assetA: parent.assetA,
      assetB: parent.assetB,
      paymentA: changes.paymentA ?? parent.paymentA,
      paymentB: changes.paymentB ?? parent.paymentB,
      expirationTime: changes.expirationTime ?? parent.expirationTime,
      status: AgreementStatus.Proposed,
      parentAgreementId: parentId,
      addendumType,
      isTerminated: false,
      forcedTransferReason: null,
      proposedRecipient: null,
      votingEnd: null,
      minVoters: 0,
      approvalCount: 0,
      rejectionCount: 0,
      createdAt: now,
      updatedAt: now,
    };

    await this.agreementRepo.save(addendum);

    if (addendumType === AddendumType.Termination) {
      await this.agreementRepo.markTerminated(parentId);
    }

    return addendum;
  }

  async getChildren(parentId: string): Promise<Agreement[]> {
    return this.agreementRepo.findByParent(parentId);
  }

  // ─── Forced Transfer & Voting ─────────────────────────────────────────

  async initiateForcedTransfer(
    agreementId: string,
    assetId: string,
    proposedRecipient: string,
    reason: ForcedTransferReason,
    minVoters: number,
    votingDurationDays: number,
  ): Promise<Agreement> {
    const asset = await this.assetRepo.findById(assetId);
    if (!asset) throw new NotFoundError("Asset", assetId);
    if (asset.status === AssetStatus.LockedInContract)
      throw new ValidationError("Asset is already locked in another contract");

    if (minVoters < 1) throw new ValidationError("minVoters must be at least 1");

    await this.assetRepo.updateStatus(assetId, AssetStatus.LockedInContract);

    const now = new Date();
    const agreement: Agreement = {
      agreementId,
      agreementType: AgreementType.ForcedTransfer,
      partyA: asset.currentOwner,
      partyB: proposedRecipient,
      assetA: assetId,
      assetB: null,
      paymentA: NO_PAYMENT,
      paymentB: NO_PAYMENT,
      expirationTime: new Date(now.getTime() + votingDurationDays * 86400000),
      status: AgreementStatus.VotingInProgress,
      parentAgreementId: null,
      addendumType: null,
      isTerminated: false,
      forcedTransferReason: reason,
      proposedRecipient,
      votingEnd: new Date(now.getTime() + votingDurationDays * 86400000),
      minVoters,
      approvalCount: 0,
      rejectionCount: 0,
      createdAt: now,
      updatedAt: now,
    };

    await this.agreementRepo.save(agreement);
    return agreement;
  }

  async castVote(agreementId: string, voterWallet: string, approve: boolean): Promise<AgreementVote> {
    const agreement = await this.getAgreement(agreementId);
    if (agreement.status !== AgreementStatus.VotingInProgress)
      throw new ValidationError("Voting is not in progress");
    if (!agreement.votingEnd) throw new ValidationError("No voting deadline set");

    const existing = await this.voteRepo.findByVoter(agreementId, voterWallet);
    if (existing) throw new ValidationError("Already voted on this agreement");

    const vote: AgreementVote = {
      agreementId,
      voter: voterWallet,
      approve,
      votedAt: new Date(),
    };
    await this.voteRepo.save(vote);

    // Update counts
    const approvals = await this.voteRepo.countApprovals(agreementId);
    const rejections = await this.voteRepo.countRejections(agreementId);
    await this.agreementRepo.updateVotingCounts(agreementId, approvals, rejections);

    // Dynamic deadline extension: if vote is within VOTE_EXTENSION_DAYS of deadline, extend
    const daysUntilEnd = (agreement.votingEnd.getTime() - Date.now()) / 86400000;
    if (daysUntilEnd < VOTE_EXTENSION_DAYS) {
      const newEnd = new Date(vote.votedAt.getTime() + VOTE_EXTENSION_DAYS * 86400000);
      if (newEnd > agreement.votingEnd) {
        await this.agreementRepo.updateVotingEnd(agreementId, newEnd);
      }
    }

    return vote;
  }

  async vetoTransfer(agreementId: string, ownerWallet: string): Promise<Agreement> {
    const agreement = await this.getAgreement(agreementId);
    if (agreement.status !== AgreementStatus.VotingInProgress)
      throw new ValidationError("Voting is not in progress");
    if (agreement.partyA !== ownerWallet)
      throw new UnauthorizedError("Only the asset owner can veto");

    if (agreement.forcedTransferReason === ForcedTransferReason.CourtOrder) {
      throw new ValidationError("Cannot veto a court order");
    }

    await this.agreementRepo.updateStatus(agreementId, AgreementStatus.Vetoed);

    // Unlock asset
    if (agreement.assetA) {
      await this.assetRepo.updateStatus(agreement.assetA, AssetStatus.Verified);
    }

    return { ...agreement, status: AgreementStatus.Vetoed };
  }

  async resolveVoting(agreementId: string): Promise<Agreement> {
    const agreement = await this.getAgreement(agreementId);
    if (agreement.status !== AgreementStatus.VotingInProgress)
      throw new ValidationError("Voting is not in progress");

    const totalVotes = await this.voteRepo.countTotal(agreementId);
    if (totalVotes < agreement.minVoters)
      throw new ValidationError(`Not enough voters: ${totalVotes}/${agreement.minVoters}`);

    const approvals = await this.voteRepo.countApprovals(agreementId);
    const approvalRate = approvals / totalVotes;

    if (approvalRate >= APPROVAL_THRESHOLD) {
      // Transfer approved — move asset to proposed recipient
      if (agreement.assetA && agreement.proposedRecipient) {
        const asset = await this.assetRepo.findById(agreement.assetA);
        if (asset) {
          asset.currentOwner = agreement.proposedRecipient;
          asset.status = AssetStatus.Verified;
          await this.assetRepo.save(asset);
        }
      }
      await this.agreementRepo.updateStatus(agreementId, AgreementStatus.Executed);
      return { ...agreement, status: AgreementStatus.Executed };
    } else {
      // Transfer rejected — return asset
      if (agreement.assetA) {
        await this.assetRepo.updateStatus(agreement.assetA, AssetStatus.Verified);
      }
      await this.agreementRepo.updateStatus(agreementId, AgreementStatus.ExpiredReverted);
      return { ...agreement, status: AgreementStatus.ExpiredReverted };
    }
  }

  async getVotes(agreementId: string): Promise<AgreementVote[]> {
    return this.voteRepo.findByAgreement(agreementId);
  }

  async getVoteByVoter(agreementId: string, voter: string): Promise<AgreementVote | null> {
    return this.voteRepo.findByVoter(agreementId, voter);
  }
}

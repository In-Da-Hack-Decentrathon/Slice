import { Elysia, t } from "elysia";
import type { AgreementService } from "../services/agreement.service";
import { DomainError } from "../../../shared/errors";
import { AgreementStatus, ForcedTransferReason } from "../../../shared/types";

function serializeAgreement(a: any) {
  return {
    ...a,
    paymentA: { amount: a.paymentA.amount.toString(), mint: a.paymentA.mint },
    paymentB: { amount: a.paymentB.amount.toString(), mint: a.paymentB.mint },
  };
}

export function transferRoutes(service: AgreementService) {
  return new Elysia({ prefix: "/api/v1/transfers" })
    .onError(({ error, set }) => {
      if (error instanceof DomainError) {
        set.status = error.statusCode;
        return { error: error.message };
      }
    })
    .post(
      "/initiate",
      async ({ body }) => {
        const agreement = await service.initiateForcedTransfer(
          body.agreementId,
          body.assetId,
          body.proposedRecipient,
          body.reason as ForcedTransferReason,
          body.minVoters,
          body.votingDurationDays,
        );
        return { data: serializeAgreement(agreement) };
      },
      {
        body: t.Object({
          agreementId: t.String(),
          assetId: t.String(),
          proposedRecipient: t.String(),
          reason: t.String(),
          minVoters: t.Number(),
          votingDurationDays: t.Number(),
        }),
        detail: { summary: "Initiate forced transfer vote (Oracle)", tags: ["Transfers"] },
      },
    )
    .post(
      "/:id/vote",
      async ({ params, body }) => {
        const vote = await service.castVote(params.id, body.voterWallet, body.approve);
        return { data: vote };
      },
      {
        params: t.Object({ id: t.String() }),
        body: t.Object({ voterWallet: t.String(), approve: t.Boolean() }),
        detail: { summary: "Cast vote on forced transfer (Verifier)", tags: ["Transfers"] },
      },
    )
    .post(
      "/:id/veto",
      async ({ params, body }) => {
        const agreement = await service.vetoTransfer(params.id, body.ownerWallet);
        return { data: serializeAgreement(agreement) };
      },
      {
        params: t.Object({ id: t.String() }),
        body: t.Object({ ownerWallet: t.String() }),
        detail: { summary: "Owner veto (proof-of-life)", tags: ["Transfers"] },
      },
    )
    .post(
      "/:id/resolve",
      async ({ params }) => {
        const agreement = await service.resolveVoting(params.id);
        return { data: serializeAgreement(agreement) };
      },
      {
        params: t.Object({ id: t.String() }),
        detail: { summary: "Resolve voting (close and execute result)", tags: ["Transfers"] },
      },
    )
    .get(
      "/:id/votes",
      async ({ params }) => {
        const votes = await service.getVotes(params.id);
        return { data: votes };
      },
      {
        params: t.Object({ id: t.String() }),
        detail: { summary: "List all votes for forced transfer", tags: ["Transfers"] },
      },
    )
    .get(
      "/active",
      async () => {
        const votings = await service.getAgreementsByStatus(AgreementStatus.VotingInProgress);
        return {
          data: votings.map((a) => ({
            agreementId: a.agreementId,
            assetId: a.assetA,
            assetOwner: a.partyA,
            proposedRecipient: a.proposedRecipient,
            reason: a.forcedTransferReason,
            votingEnd: a.votingEnd,
            minVoters: a.minVoters,
            approvalCount: a.approvalCount,
            rejectionCount: a.rejectionCount,
          })),
        };
      },
      {
        detail: { summary: "List active votings (for verifiers)", tags: ["Transfers"] },
      },
    )
    .get(
      "/pending-for/:wallet",
      async ({ params }) => {
        const votings = await service.getAgreementsByStatus(AgreementStatus.VotingInProgress);
        const pending = [];
        for (const a of votings) {
          const existingVote = await service.getVoteByVoter(a.agreementId, params.wallet);
          if (!existingVote) {
            pending.push({
              agreementId: a.agreementId,
              assetId: a.assetA,
              assetOwner: a.partyA,
              proposedRecipient: a.proposedRecipient,
              reason: a.forcedTransferReason,
              votingEnd: a.votingEnd,
              minVoters: a.minVoters,
              approvalCount: a.approvalCount,
              rejectionCount: a.rejectionCount,
            });
          }
        }
        return { data: pending };
      },
      {
        params: t.Object({ wallet: t.String() }),
        detail: { summary: "List votings where verifier hasn't voted yet", tags: ["Transfers"] },
      },
    );
}

import { Elysia, t } from "elysia";
import type { AgreementService } from "../services/agreement.service";
import { DomainError } from "../../../shared/errors";
import { AgreementType, AddendumType } from "../../../shared/types";
import { parsePagination, paginatedResponse, PaginationQuery } from "../../../shared/pagination";

const PaymentSchema = t.Object({
  amount: t.String(),
  mint: t.Union([t.String(), t.Null()]),
});

function serializePayment(p: { amount: bigint; mint: string | null }) {
  return { amount: p.amount.toString(), mint: p.mint };
}

function serializeAgreement(a: any) {
  return { ...a, paymentA: serializePayment(a.paymentA), paymentB: serializePayment(a.paymentB) };
}

export function agreementRoutes(service: AgreementService) {
  return new Elysia({ prefix: "/api/v1/deals" })
    .onError(({ error, set }) => {
      if (error instanceof DomainError) {
        set.status = error.statusCode;
        return { error: error.message };
      }
    })
    .get(
      "/",
      async ({ query }) => {
        const pagination = parsePagination(query);
        const result = await service.listAgreements(
          {
            partyWallet: query.partyWallet,
            status: query.status as any,
            type: query.type as any,
            assetId: query.assetId,
          },
          pagination,
        );
        return paginatedResponse({
          ...result,
          items: result.items.map(serializeAgreement),
        });
      },
      {
        query: t.Object({
          partyWallet: t.Optional(t.String()),
          status: t.Optional(t.String()),
          type: t.Optional(t.String()),
          assetId: t.Optional(t.String()),
          ...PaginationQuery,
        }),
        detail: {
          summary: "List agreements (optional filters + pagination)",
          description: "Filter by party wallet, status, agreement type, or asset ID. Paginated.",
          tags: ["Deals"],
        },
      },
    )
    .post(
      "/create",
      async ({ body }) => {
        const agreement = await service.createAgreement({
          agreementId: body.agreementId,
          agreementType: body.agreementType as AgreementType,
          partyA: body.partyA,
          partyB: body.partyB ?? null,
          assetA: body.assetA ?? null,
          assetB: body.assetB ?? null,
          paymentA: { amount: BigInt(body.paymentA?.amount ?? "0"), mint: body.paymentA?.mint ?? null },
          paymentB: { amount: BigInt(body.paymentB?.amount ?? "0"), mint: body.paymentB?.mint ?? null },
          expirationTime: new Date(body.expirationTime),
        });
        return { data: serializeAgreement(agreement) };
      },
      {
        body: t.Object({
          agreementId: t.String(), agreementType: t.String(),
          partyA: t.String(), partyB: t.Optional(t.String()),
          assetA: t.Optional(t.String()), assetB: t.Optional(t.String()),
          paymentA: t.Optional(PaymentSchema), paymentB: t.Optional(PaymentSchema),
          expirationTime: t.String(),
        }),
        detail: { summary: "Create agreement", tags: ["Deals"] },
      },
    )
    .post(
      "/:id/accept",
      async ({ params, body }) => {
        const agreement = await service.acceptAgreement(params.id, body.wallet);
        return { data: serializeAgreement(agreement) };
      },
      {
        params: t.Object({ id: t.String() }),
        body: t.Object({ wallet: t.String() }),
        detail: { summary: "Accept agreement (PartyB)", tags: ["Deals"] },
      },
    )
    .post(
      "/:id/addendum",
      async ({ params, body }) => {
        const addendum = await service.createAddendum(
          params.id,
          body.addendumId,
          body.addendumType as AddendumType,
          {
            paymentA: body.paymentA ? { amount: BigInt(body.paymentA.amount), mint: body.paymentA.mint } : undefined,
            paymentB: body.paymentB ? { amount: BigInt(body.paymentB.amount), mint: body.paymentB.mint } : undefined,
            expirationTime: body.expirationTime ? new Date(body.expirationTime) : undefined,
          },
        );
        return { data: serializeAgreement(addendum) };
      },
      {
        params: t.Object({ id: t.String() }),
        body: t.Object({
          addendumId: t.String(),
          addendumType: t.String(),
          paymentA: t.Optional(PaymentSchema),
          paymentB: t.Optional(PaymentSchema),
          expirationTime: t.Optional(t.String()),
        }),
        detail: { summary: "Create addendum (Modification/Termination)", tags: ["Deals"] },
      },
    )
    .get(
      "/:id/children",
      async ({ params }) => {
        const children = await service.getChildren(params.id);
        return { data: children.map(serializeAgreement) };
      },
      {
        params: t.Object({ id: t.String() }),
        detail: { summary: "List child addenda", tags: ["Deals"] },
      },
    )
    .get(
      "/by-party/:wallet",
      async ({ params, query }) => {
        const pagination = parsePagination(query);
        const result = await service.listAgreements(
          {
            partyWallet: params.wallet,
            status: query.status as any,
            type: query.type as any,
            assetId: query.assetId,
          },
          pagination,
        );
        return paginatedResponse({
          ...result,
          items: result.items.map(serializeAgreement),
        });
      },
      {
        params: t.Object({ wallet: t.String() }),
        query: t.Object({
          status: t.Optional(t.String()),
          type: t.Optional(t.String()),
          assetId: t.Optional(t.String()),
          ...PaginationQuery,
        }),
        detail: { summary: "List deals by party (with filters + pagination)", tags: ["Deals"] },
      },
    )
    .get(
      "/:id",
      async ({ params }) => {
        const agreement = await service.getAgreement(params.id);
        return { data: serializeAgreement(agreement) };
      },
      {
        params: t.Object({ id: t.String() }),
        detail: { summary: "Get deal info", tags: ["Deals"] },
      },
    );
}

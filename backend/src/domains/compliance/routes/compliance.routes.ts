import { Elysia, t } from "elysia";
import type { ComplianceService } from "../services/compliance.service";

const CompletedDisclosures = t.Optional(t.Array(t.String()));

export function complianceRoutes(service: ComplianceService) {
  return new Elysia({ prefix: "/api/v1/compliance" })
    .get(
      "/config",
      () => {
        return { data: service.getConfig() };
      },
      {
        detail: {
          summary: "Compliance policy config (gates, disclosures, flow)",
          description:
            "Authoritative server copy for Story 4 compliance surfacing. FE can migrate from static JSON to this endpoint.",
          tags: ["Compliance"],
        },
      },
    )
    .post(
      "/eligibility",
      async ({ body }) => {
        const result = await service.evaluateEligibility(body.walletAddress, {
          completedDisclosureIds: body.completedDisclosureIds,
        });
        return { data: result };
      },
      {
        body: t.Object({
          walletAddress: t.String(),
          completedDisclosureIds: CompletedDisclosures,
        }),
        detail: {
          summary: "Evaluate compliance eligibility for a wallet",
          description:
            "Returns plain-language blocking reasons and the next disclosure id (optional `completedDisclosureIds` from the client).",
          tags: ["Compliance"],
        },
      },
    );
}

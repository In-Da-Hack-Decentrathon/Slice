import { Elysia, t } from "elysia";
import type { ExecutionService } from "../services/execution.service";
import { DomainError } from "../../../shared/errors";

export function executionRoutes(service: ExecutionService) {
  return new Elysia({ prefix: "/api/v1/deals" })
    .onError(({ error, set }) => {
      if (error instanceof DomainError) {
        set.status = error.statusCode;
        return { error: error.message };
      }
    })
    .post(
      "/:id/execute",
      async ({ params }) => {
        const agreement = await service.executeAgreement(params.id);
        return { data: agreement };
      },
      {
        params: t.Object({ id: t.String() }),
        detail: { summary: "Execute agreement (atomic swap)", tags: ["Execution"] },
      },
    )
    .post(
      "/resolve-expired",
      async () => {
        const resolved = await service.resolveExpired();
        return { data: resolved, count: resolved.length };
      },
      {
        detail: { summary: "Resolve expired agreements", tags: ["Execution"] },
      },
    );
}

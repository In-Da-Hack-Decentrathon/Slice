import { createError, getRouterParam, readBody } from "h3";
import {
  castVote,
  getVisualization,
} from "../../../../utils/notaryMockData";
import {
  getViewerNotaryId,
  requireNotarySession,
} from "../../../../utils/notaryGate";
import {
  proxyNotaryJson,
  requireNotaryUpstream,
} from "../../../../utils/notaryUpstream";

export default defineEventHandler(async (event) => {
  requireNotarySession(event);
  const notaryId = getViewerNotaryId(event);
  if (!notaryId) {
    throw createError({
      statusCode: 403,
      message: "notary_identity_required",
    });
  }
  const ballotId = getRouterParam(event, "ballotId");
  if (!ballotId) {
    throw createError({ statusCode: 400, message: "ballot_id_required" });
  }
  const body = await readBody<{ choice?: string }>(event);
  if (!body?.choice || typeof body.choice !== "string") {
    throw createError({ statusCode: 422, message: "choice_required" });
  }

  const config = useRuntimeConfig(event);
  const mode = requireNotaryUpstream(config);

  if (mode === "proxy") {
    return await proxyNotaryJson(
      event,
      config.notaryBackendBaseUrl,
      `/ballots/${encodeURIComponent(ballotId)}/votes`,
      { method: "POST", body },
    );
  }

  const r = castVote(ballotId, notaryId, body.choice);
  if ("error" in r) {
    if (r.error === "not_found") {
      throw createError({ statusCode: 404, message: "ballot_not_found" });
    }
    if (r.error === "closed") {
      throw createError({ statusCode: 409, message: "ballot_closed" });
    }
    if (r.error === "already_voted") {
      throw createError({ statusCode: 409, message: "already_voted" });
    }
    if (r.error === "invalid_choice") {
      throw createError({ statusCode: 422, message: "invalid_choice" });
    }
  }
  const visualization = getVisualization(ballotId, notaryId);
  if (!visualization) {
    throw createError({ statusCode: 404, message: "ballot_not_found" });
  }
  return { ok: true as const, visualization };
});

import { createError, getRouterParam } from "h3";
import { getVisualization } from "../../../../utils/notaryMockData";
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
  const ballotId = getRouterParam(event, "ballotId");
  if (!ballotId) {
    throw createError({ statusCode: 400, message: "ballot_id_required" });
  }

  const config = useRuntimeConfig(event);
  const mode = requireNotaryUpstream(config);

  if (mode === "proxy") {
    return await proxyNotaryJson(
      event,
      config.notaryBackendBaseUrl,
      `/ballots/${encodeURIComponent(ballotId)}/visualization`,
    );
  }

  const viewerNotaryId = getViewerNotaryId(event);
  const viz = getVisualization(ballotId, viewerNotaryId);
  if (!viz) {
    throw createError({ statusCode: 404, message: "ballot_not_found" });
  }
  return { ok: true as const, visualization: viz };
});

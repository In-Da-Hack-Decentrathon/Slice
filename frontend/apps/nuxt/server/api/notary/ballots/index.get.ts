import { getQuery } from "h3";
import { listBallotsForViewer } from "../../../utils/notaryMockData";
import { getViewerNotaryId, requireNotarySession } from "../../../utils/notaryGate";
import {
  proxyNotaryJson,
  requireNotaryUpstream,
} from "../../../utils/notaryUpstream";

export default defineEventHandler(async (event) => {
  requireNotarySession(event);
  const config = useRuntimeConfig(event);
  const mode = requireNotaryUpstream(config);

  if (mode === "proxy") {
    const q = getQuery(event);
    const filter = q.filter;
    const sp = new URLSearchParams();
    if (filter === "open" || filter === "closed") {
      sp.set("filter", filter);
    }
    const qs = sp.toString();
    const path = qs ? `/ballots?${qs}` : "/ballots";
    return await proxyNotaryJson(
      event,
      config.notaryBackendBaseUrl,
      path,
    );
  }

  const viewerId = getViewerNotaryId(event);
  const q = getQuery(event);
  const filter = q.filter;
  let ballots = listBallotsForViewer(viewerId);
  if (filter === "open" || filter === "closed") {
    ballots = ballots.filter((b) => b.status === filter);
  }
  return { ballots };
});

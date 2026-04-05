/**
 * Best-effort parsing of Ory Kratos webhook JSON (identity flows, ADR STA-82 §6 audit hook).
 * Payload shapes vary by Kratos version and webhook template — keep this defensive.
 */

export type KratosWebhookSummary = {
  eventType: string | null;
  identityId: string | null;
};

export function summarizeKratosWebhookPayload(payload: unknown): KratosWebhookSummary {
  if (!payload || typeof payload !== "object") {
    return { eventType: null, identityId: null };
  }
  const o = payload as Record<string, unknown>;
  const eventType =
    typeof o.type === "string"
      ? o.type
      : typeof o.trigger === "string"
        ? o.trigger
        : typeof o.event === "string"
          ? o.event
          : null;

  let identityId: string | null = null;
  if (o.identity && typeof o.identity === "object") {
    const id = (o.identity as { id?: string }).id;
    if (typeof id === "string") identityId = id;
  }
  if (!identityId && typeof o.identity_id === "string") identityId = o.identity_id;

  return { eventType, identityId };
}

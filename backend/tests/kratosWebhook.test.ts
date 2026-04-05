/**
 * Run: npm run test:unit
 */
import assert from "node:assert/strict";
import { summarizeKratosWebhookPayload } from "../src/kratosWebhook.js";

assert.deepEqual(summarizeKratosWebhookPayload(null), {
  eventType: null,
  identityId: null,
});

assert.deepEqual(
  summarizeKratosWebhookPayload({
    type: "identity.updated",
    identity: { id: "kratos-uuid-1", traits: {} },
  }),
  { eventType: "identity.updated", identityId: "kratos-uuid-1" },
);

assert.deepEqual(
  summarizeKratosWebhookPayload({
    trigger: "identity.created",
    identity_id: "legacy-id",
  }),
  { eventType: "identity.created", identityId: "legacy-id" },
);

console.log("kratosWebhook tests ok");

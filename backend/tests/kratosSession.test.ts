/**
 * Run: npm run test:unit
 */
import assert from "node:assert/strict";
import { publicWhoamiForSession } from "../src/kratos.js";

const prev = process.env.KRATOS_SESSION_EXPOSE_FULL_WHOAMI;
try {
  delete process.env.KRATOS_SESSION_EXPOSE_FULL_WHOAMI;
  const slim = publicWhoamiForSession({
    id: "sess-1",
    active: true,
    identity: { id: "id-1", traits: { email: "a@b.c" } },
  }) as Record<string, unknown>;
  const idn = slim.identity as { id?: string; traits?: unknown };
  assert.equal(idn?.traits, undefined);
  assert.equal(idn?.id, "id-1");
  assert.equal(slim.id, "sess-1");

  process.env.KRATOS_SESSION_EXPOSE_FULL_WHOAMI = "true";
  const full = publicWhoamiForSession({
    identity: { id: "x", traits: { email: "z@z.z" } },
  }) as Record<string, unknown>;
  assert.ok((full.identity as { traits?: { email?: string } })?.traits?.email);
} finally {
  if (prev === undefined) delete process.env.KRATOS_SESSION_EXPOSE_FULL_WHOAMI;
  else process.env.KRATOS_SESSION_EXPOSE_FULL_WHOAMI = prev;
}

console.log("kratosSession tests ok");

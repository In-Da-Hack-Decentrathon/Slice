/**
 * Run: npm run test:unit
 */
import assert from "node:assert/strict";
import { resolveKratosProxyTarget } from "../src/kratos.js";

const base = "http://127.0.0.1:4433";

function req(path: string, search = ""): string {
  return `https://bff.example/v1/auth/kratos${path}${search}`;
}

const ok = resolveKratosProxyTarget(req("/sessions/whoami"), base);
assert.ok(ok.ok);
assert.equal(ok.ok && ok.url.href, "http://127.0.0.1:4433/sessions/whoami");

const okRoot = resolveKratosProxyTarget(req(""), base);
assert.ok(okRoot.ok);
assert.equal(okRoot.ok && okRoot.url.pathname, "/");

const okQuery = resolveKratosProxyTarget(req("/self-service/login", "?flow=abc"), base);
assert.ok(okQuery.ok);
assert.ok(okQuery.ok && okQuery.url.search.includes("flow=abc"));

for (const bad of [
  "//evil.example/x",
  "///evil.example",
  "////evil.example/y",
]) {
  const r = resolveKratosProxyTarget(req(bad), base);
  assert.equal(r.ok, false, `expected reject: ${bad}`);
}

console.log("kratosProxy tests ok");

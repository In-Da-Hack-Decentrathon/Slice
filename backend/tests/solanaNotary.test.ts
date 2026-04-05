import assert from "node:assert/strict";
import { PublicKey } from "@solana/web3.js";
import {
  defaultRpcUrlForCluster,
  globalStatePda,
  parseGlobalStateData,
  redactRpcUrl,
} from "../src/solanaNotary.js";

const sampleAdmin = new PublicKey("4BUQP2VN4gf5Bb1cZkYBgNbsUjkJ6RBZmPGnMAxHat5m");

function encodeGlobalStateFixture(): Buffer {
  const disc = Buffer.alloc(8, 0);
  const body = Buffer.alloc(4 + 1 + 32 + 4 + 1);
  let o = 0;
  body.writeUInt32LE(10, o);
  o += 4;
  body.writeUInt8(0, o);
  o += 1;
  sampleAdmin.toBuffer().copy(body, o);
  o += 32;
  body.writeUInt32LE(11, o);
  o += 4;
  body.writeUInt8(42, o);
  return Buffer.concat([disc, body]);
}

let passed = 0;
function test(name: string, fn: () => void) {
  try {
    fn();
    console.log("ok —", name);
    passed += 1;
  } catch (e) {
    console.error("fail —", name);
    throw e;
  }
}

test("defaultRpcUrlForCluster devnet", () => {
  assert.equal(defaultRpcUrlForCluster("devnet"), "https://api.devnet.solana.com");
});

test("redactRpcUrl strips query secrets", () => {
  assert.match(
    redactRpcUrl("https://example.com/rpc?api-key=SECRET"),
    /api-key=\*\*\*/,
  );
});

test("parseGlobalStateData round-trip layout", () => {
  const buf = encodeGlobalStateFixture();
  const g = parseGlobalStateData(buf);
  assert(g);
  assert.equal(g.totalActiveNotaries, 10);
  assert.equal(g.emergencyMode, false);
  assert.equal(g.adminDaoPubkey, sampleAdmin.toBase58());
  assert.equal(g.nextNotaryId, 11);
  assert.equal(g.bump, 42);
});

test("globalStatePda is deterministic", () => {
  const pid = new PublicKey("4BUQP2VN4gf5Bb1cZkYBgNbsUjkJ6RBZmPGnMAxHat5m");
  const a = globalStatePda(pid).toBase58();
  const b = globalStatePda(pid).toBase58();
  assert.equal(a, b);
});

test("parseGlobalStateData rejects short buffer", () => {
  assert.equal(parseGlobalStateData(Buffer.alloc(10)), null);
});

console.log(`solanaNotary tests: ${passed} passed`);

/**
 * Run: npm run test:unit
 */
import assert from "node:assert/strict";
import { privateKeyToAccount } from "viem/accounts";
import { buildWalletLinkMessage, verifyEip191PersonalSign } from "../src/walletLink.js";

const issuedAt = "2026-01-01T00:00:00.000Z";

assert.equal(
  buildWalletLinkMessage({
    identityId: "abc",
    nonce: "n1",
    issuedAt,
  }),
  [
    "Slide wallet link (ADR STA-82 §6)",
    "identity_id:abc",
    "nonce:n1",
    `issued_at:${issuedAt}`,
  ].join("\n"),
);

const account = privateKeyToAccount(
  "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80",
);
const message = buildWalletLinkMessage({
  identityId: "id-demo",
  nonce: "nonce-demo",
  issuedAt,
});
const signature = await account.signMessage({ message });
assert.equal(
  await verifyEip191PersonalSign({
    address: account.address,
    message,
    signature,
  }),
  true,
);

console.log("walletLink tests ok");

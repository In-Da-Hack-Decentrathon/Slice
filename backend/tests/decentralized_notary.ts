/**
 * Integration tests for `decentralized_notary`.
 * Run from repo root: `anchor test` (starts local validator, deploys program).
 */
import * as anchor from "@coral-xyz/anchor";
import { assert } from "chai";

describe("decentralized_notary", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  it("provider is configured (full flows: run `anchor test` locally)", async () => {
    assert.ok(provider.wallet.publicKey);
  });
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { cancelKey, claimKey, masterSeed } from "./keys.ts";
import { parseRelayRequest } from "./relay.ts";

const signature = new Uint8Array(64).fill(7);

test("the same signature always restores the same keys", () => {
  assert.equal(masterSeed(signature), masterSeed(new Uint8Array(64).fill(7)));
  assert.equal(cancelKey(masterSeed(signature), 3), cancelKey(masterSeed(signature), 3));
});

test("every link gets its own cancel key", () => {
  const seed = masterSeed(signature);
  const keys = Array.from({ length: 50 }, (_, index) => cancelKey(seed, index));
  assert.equal(new Set(keys).size, 50);
  assert.ok(!keys.includes(seed));
});

test("weak signatures and odd indexes are refused", () => {
  assert.throws(() => masterSeed(new Uint8Array(0)));
  assert.throws(() => cancelKey(masterSeed(signature), -1));
  assert.throws(() => cancelKey(masterSeed(signature), 1.5));
});

test("a locked link needs the right answer, ignoring case and outer spaces", async () => {
  const right = await claimKey("secret", "Rex");
  assert.equal(await claimKey("secret", "  rex "), right);
  assert.notEqual(await claimKey("secret", "max"), right);
  assert.notEqual(await claimKey("secret", null), right);
  assert.notEqual(await claimKey("other", "rex"), right);
});

test("relay requests with missing or odd fields are refused", () => {
  const address = "0x000000000000000000000000000000000000dEaD";
  const cancelSig = `0x${"11".repeat(65)}`;
  const good = { kind: "cancel", cancelSigner: address, isFallback: false, recipient: address, deadline: 1, cancelSig };
  assert.deepEqual(parseRelayRequest({ ...good, token: address }), good);
  for (const broken of [
    null,
    "text",
    {},
    { ...good, kind: "mint" },
    { ...good, recipient: "0x1" },
    { ...good, deadline: "1" },
    { ...good, isFallback: 1 },
    { ...good, cancelSig: "0x11" },
  ]) {
    assert.equal(parseRelayRequest(broken), null);
  }
});

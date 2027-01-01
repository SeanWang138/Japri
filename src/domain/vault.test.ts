import assert from "node:assert/strict";
import { test } from "node:test";
import {
  decodePayload,
  encodePayload,
  estimateRevokeCostCents,
  isAddress,
  nextIndex,
  parseRecoveryFile,
  payloadFromLink,
  planRevoke,
  type ClaimPayload,
} from "./vault.ts";

const address = `0x${"ab".repeat(20)}`;
const payload: ClaimPayload = {
  v: 1,
  cs: address,
  s: "secret",
  lock: 1,
  q: "Di mana kita ketemu? ☕",
  min: 1000,
  exp: 1_800_000_000_000,
  dsig: "signature",
};

test("round-trips a claim payload, including non-ASCII questions", () => {
  assert.deepEqual(decodePayload(encodePayload(payload)), payload);
  assert.deepEqual(
    payloadFromLink(`https://x.test/claim#${encodePayload(payload)}`),
    payload,
  );
});

test("rejects damaged or hostile payloads", () => {
  assert.equal(decodePayload(""), null);
  assert.equal(decodePayload("not-base64!"), null);
  assert.equal(decodePayload(encodePayload({ ...payload, min: 1 })), null);
  assert.equal(decodePayload(encodePayload({ ...payload, min: 999_999 })), null);
  assert.equal(decodePayload(encodePayload({ ...payload, cs: "0x1" })), null);
  assert.equal(decodePayload(encodePayload({ ...payload, q: undefined })), null);
  assert.equal(decodePayload(encodePayload({ ...payload, exp: 1e300 })), null);
  assert.equal(payloadFromLink("https://x.test/claim"), null);
});

test("plans a revoke the way BR-05 describes", () => {
  assert.deepEqual(planRevoke(540), { kind: "swap", swapCents: 532 });
  assert.deepEqual(planRevoke(150), { kind: "swap", swapCents: 142 });
  assert.deepEqual(planRevoke(149), { kind: "sweep", sweepCents: 141 });
  assert.deepEqual(planRevoke(8), { kind: "empty" });
});

test("estimates revoke cost from the measured points", () => {
  assert.equal(estimateRevokeCostCents(500), 45);
  assert.equal(estimateRevokeCostCents(1000), 56);
  assert.equal(estimateRevokeCostCents(5000), 145);
  assert.equal(estimateRevokeCostCents(3000), 101);
});

test("never reuses an index, even for unfunded vaults", () => {
  assert.equal(nextIndex([]), 0);
  assert.equal(nextIndex([{ index: 0 }, { index: 4 }, { index: 2 }]), 5);
});

test("validates addresses and recovery files", () => {
  assert.equal(isAddress(address), true);
  assert.equal(isAddress("0x123"), false);
  const file = {
    kind: "japri-recovery",
    version: 1,
    index: 0,
    vault: address,
    cancelSigner: address,
    cancelKey: "key",
    netCents: 500,
    createdAt: 1,
    expiresAt: 2,
  };
  assert.deepEqual(parseRecoveryFile(JSON.stringify(file)), file);
  assert.equal(parseRecoveryFile("{}"), null);
  assert.equal(parseRecoveryFile(JSON.stringify({ ...file, createdAt: 1e300 })), null);
  assert.equal(parseRecoveryFile("oops"), null);
  assert.equal(parseRecoveryFile(JSON.stringify({ ...file, netCents: -1 })), null);
});

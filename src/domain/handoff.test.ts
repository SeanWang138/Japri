import assert from "node:assert/strict";
import { test } from "node:test";
import {
  fundingCents,
  parseUsd,
  revocableCents,
  reviewDraft,
  unlocks,
} from "./handoff.ts";

const draft = { amount: "10", locked: false, question: "", answer: "" };

test("parses dollars into cents without float drift", () => {
  assert.equal(parseUsd("10"), 1000);
  assert.equal(parseUsd("4.99"), 499);
  assert.equal(parseUsd("19.9"), 1990);
  for (const bad of ["", "abc", "-5", "1.234", "1e3"]) {
    assert.equal(parseUsd(bad), null);
  }
});

test("matches the fee examples in BR-01 and BR-05", () => {
  assert.equal(fundingCents(1000), 1040);
  assert.equal(revocableCents(500), 532);
});

test("enforces the amount limits", () => {
  assert.equal(reviewDraft({ ...draft, amount: "4.99" }).ok, false);
  assert.equal(reviewDraft({ ...draft, amount: "5" }).ok, true);
  assert.equal(reviewDraft({ ...draft, amount: "50" }).ok, true);
  assert.equal(reviewDraft({ ...draft, amount: "50.01" }).ok, false);
});

test("requires a complete challenge when locked", () => {
  const locked = { ...draft, locked: true, question: "Where did we meet?" };
  assert.equal(reviewDraft(locked).ok, false);
  assert.equal(reviewDraft({ ...locked, answer: "Bandung" }).ok, true);
});

test("unlocks on the right answer only", () => {
  const challenge = { question: "Where did we meet?", answer: "Bandung" };
  assert.equal(unlocks(challenge, " bandung "), true);
  assert.equal(unlocks(challenge, "Jakarta"), false);
  assert.equal(unlocks(null, ""), true);
});

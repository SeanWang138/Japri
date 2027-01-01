import assert from "node:assert/strict";
import { test } from "node:test";
import {
  amountIn,
  draftNetCents,
  formatZec,
  fundingCents,
  parseUsd,
  parseZec,
  quoteDraft,
  revocableCents,
  reviewDraft,
  unlocks,
} from "./handoff.ts";

const draft = { amount: "10", unit: "USDT" as const, locked: false, question: "", answer: "" };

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

test("ZEC and USDT describe the same link", () => {
  assert.equal(amountIn("ZEC", 1000), "0.0104");
  assert.equal(amountIn("USDT", 1000), "10");
  assert.equal(amountIn("USDT", 1250), "12.50");
  for (let cents = 500; cents <= 5000; cents++) {
    assert.equal(draftNetCents({ amount: amountIn("ZEC", cents), unit: "ZEC" }), cents);
    assert.equal(draftNetCents({ amount: amountIn("USDT", cents), unit: "USDT" }), cents);
  }
});

test("reads ZEC without float drift and never rounds up", () => {
  assert.equal(parseZec("0.0104"), 1040);
  assert.equal(parseZec(".05"), 5000);
  assert.equal(parseZec("0.01040999"), 1040);
  assert.equal(formatZec(5000), "0.05");
  assert.equal(formatZec(100_000), "1");
  for (const bad of ["", ".", "abc", "-1", "0.123456789", "1e3"]) assert.equal(parseZec(bad), null);
});

test("quotes any typed amount, even outside the limits", () => {
  assert.deepEqual(quoteDraft({ amount: "900", unit: "USDT" }), { sendCents: 90040, getCents: 90000 });
  assert.deepEqual(quoteDraft({ amount: "0.9004", unit: "ZEC" }), { sendCents: 90040, getCents: 90000 });
  assert.deepEqual(quoteDraft({ amount: "0.0001", unit: "ZEC" }), { sendCents: 10, getCents: 0 });
  for (const amount of ["", "0", "0.00", "abc"]) {
    assert.equal(quoteDraft({ amount, unit: "USDT" }), null);
    assert.equal(quoteDraft({ amount, unit: "ZEC" }), null);
  }
});

test("limits hold in ZEC too", () => {
  assert.equal(reviewDraft({ ...draft, unit: "ZEC", amount: "0.0054" }).ok, true);
  assert.equal(reviewDraft({ ...draft, unit: "ZEC", amount: "0.0539" }).ok, false);
  assert.equal(reviewDraft({ ...draft, unit: "ZEC", amount: "0.0001" }).ok, false);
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

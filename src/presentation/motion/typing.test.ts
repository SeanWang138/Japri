import assert from "node:assert/strict";
import { test } from "node:test";
import { loopSeconds, takeCharacters, typedAt } from "./typing.ts";

const phrases = ["chats.", "agents."];

test("starts and ends the loop on the full first phrase", () => {
  assert.deepEqual(typedAt(phrases, 0), { index: 0, text: "chats." });
  assert.deepEqual(typedAt(phrases, loopSeconds(phrases)), { index: 0, text: "chats." });
});

test("only ever shows a prefix of one phrase, changing one letter at a time", () => {
  let previous = typedAt(phrases, 0).text;
  const seen = new Set([previous]);
  for (let time = 0; time < loopSeconds(phrases); time += 1 / 120) {
    const { index, text: shown } = typedAt(phrases, time);
    assert.ok(phrases[index].startsWith(shown));
    assert.ok(Math.abs(shown.length - previous.length) <= 1);
    seen.add(shown);
    previous = shown;
  }
  assert.ok(seen.has("agents.") && seen.has(""));
});

test("never splits a surrogate pair", () => {
  assert.equal(takeCharacters("a🦋b", 2), "a🦋");
  assert.equal(takeCharacters("abc", -1), "");
});

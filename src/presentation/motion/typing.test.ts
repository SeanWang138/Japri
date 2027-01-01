import assert from "node:assert/strict";
import { test } from "node:test";
import { takeCharacters, typingBeats } from "./typing.ts";

const phrases = ["chats.", "agents."];

test("starts on the full first phrase and holds each phrase longest", () => {
  const beats = typingBeats(phrases);
  const [first] = beats;
  assert.deepEqual([first.index, first.text], [0, "chats."]);
  const full = beats.filter(({ index, text }) => text === phrases[index]);
  assert.equal(full.length, phrases.length);
  assert.ok(beats.every(({ seconds }) => seconds > 0 && seconds <= first.seconds));
});

test("only ever shows a prefix of one phrase, changing one letter at a time", () => {
  const beats = typingBeats(phrases);
  beats.forEach(({ index, text }, at) => {
    const next = beats[(at + 1) % beats.length];
    assert.ok(phrases[index].startsWith(text));
    assert.equal(Math.abs(next.text.length - text.length), 1);
  });
  assert.ok(beats.some(({ text }) => text === ""));
});

test("never splits a surrogate pair", () => {
  assert.equal(takeCharacters("a🦋b", 2), "a🦋");
  assert.equal(takeCharacters("abc", -1), "");
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { contains, draw, toFaces, type Box } from "./iso.ts";

const cube: Box = { x: 0, y: 0, z: 0, w: 1, d: 1, h: 1 };
const lid: Box = { ...cube, z: 1 };

test("a box shows two sides and its top", () => {
  assert.deepEqual(
    toFaces([cube]).map(({ kind }) => kind),
    ["side", "side", "top"],
  );
});

test("higher and nearer boxes are painted last", () => {
  const near: Box = { ...cube, x: 2 };
  assert.deepEqual(toFaces([lid, near, cube]), toFaces([cube, near, lid]));
  assert.deepEqual(toFaces([lid, cube]).slice(3), toFaces([lid]));
});

test("contains works for either winding", () => {
  const square: [number, number][] = [[0, 0], [2, 0], [2, 2], [0, 2]];
  assert.ok(contains(square, [1, 1]));
  assert.ok(contains(square.toReversed(), [1, 1]));
  assert.ok(!contains(square, [3, 1]));
});

test("draw covers the grid once and repeats exactly", () => {
  const { lines, phases } = draw([cube, lid]);
  const count = (key: "blank" | "top" | "side") =>
    phases.reduce((total, phase) => total + phase[key].split("z").length - 1, 0);

  assert.equal(lines.length, 6);
  assert.equal(count("blank"), 400);
  assert.ok(count("side") > count("top") && count("top") > 0);
  assert.deepEqual(draw([lid, cube]), { lines, phases });
});

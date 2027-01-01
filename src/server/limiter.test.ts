import assert from "node:assert/strict";
import { test } from "node:test";
import { createLimiter } from "./limiter.ts";

test("each visitor gets a fixed number of tries per window", () => {
  const allow = createLimiter({ limit: 2, windowMs: 1000 });
  assert.deepEqual([allow("a", 0), allow("a", 1), allow("a", 2), allow("b", 2)], [true, true, false, true]);
  assert.equal(allow("a", 1001), true);
});

test("a flood of new visitors cannot grow memory without bound", () => {
  const allow = createLimiter({ limit: 1, windowMs: 1000, maxKeys: 2 });
  assert.deepEqual([allow("a", 0), allow("b", 0), allow("c", 0)], [true, true, false]);
  assert.equal(allow("c", 1000), true);
});

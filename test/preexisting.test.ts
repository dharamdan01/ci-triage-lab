import { test } from "node:test";
import assert from "node:assert/strict";
import { add } from "../src/math.js";

test("SYNTHETIC pre-existing failure", () => {
  assert.equal(add(2, 2), 5, "SYNTHETIC pre-existing failure");
});

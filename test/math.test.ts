import { test } from "node:test";
import assert from "node:assert/strict";
import { add, multiply } from "../src/math.js";

test("pre-existing failure simulation", () => {
  assert.equal(add(2, 2), 5, "SYNTHETIC pre-existing failure");
});

test("multiply returns the product of two numbers", () => {
  assert.equal(multiply(2, 3), 6);
});

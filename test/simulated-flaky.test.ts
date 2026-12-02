import { test } from "node:test";
import assert from "node:assert/strict";
import { randomInt } from "node:crypto";

test("SIMULATED FLAKY TEST", () => {
  const outcome = randomInt(0, 2);

  console.log(`[SIMULATED] Random outcome: ${outcome}`);

  assert.equal(
    outcome,
    1,
    "SIMULATED FLAKY TEST: random draw was 0"
  );
});
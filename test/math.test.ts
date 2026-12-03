import { test, expect } from "@jest/globals";
import { add, multiply } from "../src/math.js";

test("add returns the sum of two numbers", () => {
  expect(add(2, 3)).toBe(5);
});

test("multiply returns the product of two numbers", () => {
  expect(multiply(2, 3)).toBe(6);
});

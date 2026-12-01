// Validates that every ground-truth label file is well-formed.
// This only checks structure; it never inspects CI results.
import { readdirSync, readFileSync } from "node:fs";

const dir = "ground-truth";
const files = readdirSync(dir).filter((f) => f.endsWith(".json"));
const required = ["scenario_id", "title", "simulated", "base", "head", "expected", "ground_truth"];
const categories = ["code-related", "pre-existing-unrelated", "flaky-simulated", "infrastructure-simulated"];
let problems = 0;

if (files.length !== 4) {
  console.error(`expected 4 label files, found ${files.length}`);
  problems++;
}

for (const file of files) {
  const label = JSON.parse(readFileSync(`${dir}/${file}`, "utf8"));
  for (const key of required) {
    if (!(key in label)) {
      console.error(`${file}: missing "${key}"`);
      problems++;
    }
  }
  if (!categories.includes(label.ground_truth?.category)) {
    console.error(`${file}: invalid ground_truth.category`);
    problems++;
  }
  if (typeof label.ground_truth?.failure_relevant_to_change !== "boolean") {
    console.error(`${file}: ground_truth.failure_relevant_to_change must be a boolean`);
    problems++;
  }
}

if (problems > 0) process.exit(1);
console.log(`OK: ${files.length} label files valid`);

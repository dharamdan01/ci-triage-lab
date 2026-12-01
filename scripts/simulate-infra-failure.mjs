// SIMULATED infrastructure failure (Scenario 4).
//
// Attempts a real DNS lookup of a host under the reserved ".invalid" TLD
// (RFC 2606), which can never resolve. The resulting error looks exactly like a
// real network/registry outage, but it is deterministic and harmless.
// The failure is NOT hidden: the script exits non-zero so the CI check fails.
import { lookup } from "node:dns/promises";

const host = "registry.simulated-outage.invalid";

console.log("[SIMULATED] Scenario 4: external dependency / network failure");
console.log(`[SIMULATED] Pretending to download a build dependency from ${host}`);

try {
  await lookup(host);
  console.log("Unexpectedly resolved a .invalid host; failing anyway.");
} catch (err) {
  console.error(`[SIMULATED] network error: ${err.code ?? "UNKNOWN"} while contacting ${host}`);
  console.error(`[SIMULATED] ${err.message}`);
}

console.error("[SIMULATED] Result: external dependency unreachable. This is NOT a code defect.");
process.exit(1);

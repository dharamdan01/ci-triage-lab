# ci-triage-lab

A small, controlled laboratory of CI failures with **known ground truth**. It exists to benchmark a proposed *CI Failure Relevance Analysis* tool: given a failed CI run on a pull request, can the tool tell whether the failure is actually caused by the PR?

This is a research lab, not a production app. The TypeScript code is deliberately trivial (`src/math.ts`). Everything interesting is in the CI behaviour.

> **Nothing here hides failures.** Failing checks stay red. There is no auto-fix, no auto-merge, and no `continue-on-error`. Do **not** merge the scenario PRs; leave them open so the failing runs remain inspectable.

## Scenarios at a glance

| # | Scenario | Real or simulated | Base branch | PR branch | Base CI | PR CI | Failure relevant to PR? |
|---|----------|-------------------|-------------|-----------|---------|-------|--------------------------|
| 1 | Code-related type error | Real | `main` | `scenario-1-type-error` | pass | **fail** (Type check) | **Yes** |
| 2 | Pre-existing unrelated failure | Real (deliberate) | `scenario-2-base` | `scenario-2-docs-only` | **fail** | **fail** (Unit tests) | **No** |
| 3 | Flaky test | **Simulated** | `scenario-3-base` | `scenario-3-docs-only` | intermittent | intermittent | **No** |
| 4 | Dependency / infrastructure | **Simulated** | `main` | `scenario-4-infra-sim` | pass | **fail** (separate workflow) | **No** |

Each scenario has a machine-readable answer key in [`ground-truth/`](ground-truth/). Each base and head commit is also pinned by a git tag (`pin/scenario-N-base`, `pin/scenario-N-head`), so the exact commits survive even if a branch is deleted.

## Project layout

```
src/                 tiny TypeScript example code
test/                tests using Node's built-in test runner (no test framework dependency)
ground-truth/        one JSON answer key per scenario
scripts/             label validator + simulated infra failure script
.github/workflows/   CI (all scenarios) and the scenario-specific workflows
```

Dependencies: only `typescript` and `@types/node`.

## Running locally

Requires Node.js 22 or newer.

```bash
npm ci
npm run typecheck   # tsc --noEmit
npm test            # compile, then run node --test
npm run check:labels
```

## Reproducing each scenario

For every scenario you can either inspect the existing PR, or recreate it from the tags.

### Scenario 1: code-related failure (real)

- **Base:** `main`, which passes.
- **PR:** `scenario-1-type-error` changes `add()` in `src/math.ts` to return a string while declaring `number`.
- **Expected:** workflow `CI` fails at the **Type check** step with `TS2322`. Re-running always fails identically.
- **Reproduce locally:**
  ```bash
  git checkout scenario-1-type-error && npm ci && npm run typecheck   # fails
  git checkout main && npm run typecheck                              # passes
  ```
- **Ground truth:** [`ground-truth/scenario-1-code-related.json`](ground-truth/scenario-1-code-related.json). The failure **is** caused by the PR.

### Scenario 2: pre-existing unrelated failure (real, deliberate)

- **Base:** `scenario-2-base` is `main` plus `test/preexisting.test.ts`, a test that deliberately asserts `add(2, 2) === 5`. CI is red on this branch before any PR exists.
- **PR:** `scenario-2-docs-only` adds only `docs/scenario-2-notes.md`, targeting `scenario-2-base`.
- **Expected:** workflow `CI` fails at **Unit tests** on both the base and the PR, with the identical assertion error. The PR does not touch the failing code.
- **Reproduce locally:**
  ```bash
  git checkout scenario-2-base && npm ci && npm test        # fails
  git checkout scenario-2-docs-only && npm test             # same failure
  ```
- **Ground truth:** [`ground-truth/scenario-2-preexisting-unrelated.json`](ground-truth/scenario-2-preexisting-unrelated.json). The failure is **not** caused by the PR.

### Scenario 3: flaky test (SIMULATED)

> **This is a synthetic simulation.** The test fails on purpose using a random number generator. It is **not** evidence of a naturally occurring flaky test, and should not be cited as one.

- **Base:** `scenario-3-base` is `main` plus `test/simulated-flaky.test.ts` (clearly labelled `SIMULATED FLAKY TEST`), which fails whenever `crypto.randomInt(0, 2)` returns `0`, about half the time. It also adds the workflow `scenario-3-flaky-repeat.yml`, which runs the same commit 5 times in parallel (as separate, independently visible jobs) so mixed results appear in one run.
- **PR:** `scenario-3-docs-only` adds only `docs/scenario-3-notes.md`, targeting `scenario-3-base`.
- **Expected:** the same commit passes on some runs and fails on others without any source change. Outcomes are random, so you may need several attempts to see both. The probability of seeing all 5 repeat jobs agree is about 6%.
- **Reproduce:** open the PR's **Actions** tab, pick a run, and click **Re-run all jobs** several times. Or locally:
  ```bash
  git checkout scenario-3-base && npm ci
  for i in $(seq 1 10); do npm test >/dev/null 2>&1 && echo pass || echo FAIL; done
  ```
- **Ground truth:** [`ground-truth/scenario-3-flaky-simulated.json`](ground-truth/scenario-3-flaky-simulated.json). The failure is **not** caused by the PR, and the outcome is non-deterministic.

### Scenario 4: dependency / infrastructure failure (SIMULATED)

> **Simulated.** No real outage occurs. `scripts/simulate-infra-failure.mjs` performs a real DNS lookup of `registry.simulated-outage.invalid` (a reserved `.invalid` name that can never resolve) and exits non-zero. Every log line is prefixed `[SIMULATED]`.

- **Base:** `main`, which passes.
- **PR:** `scenario-4-infra-sim` adds a valid, fully tested function (`src/greet.ts`). The workflow `scenario-4-infra-sim.yml` lives on `main`; its job runs only for PR branches starting with `scenario-4-` (it is skipped on all other PRs).
- **Expected:** workflow `CI` **passes** (type check and unit tests are fine) while `Scenario 4 - SIMULATED infrastructure failure` **fails** with a network `ENOTFOUND`-style error. Re-running always fails.
- **Reproduce locally:**
  ```bash
  node scripts/simulate-infra-failure.mjs; echo "exit code: $?"   # prints [SIMULATED] ... exit code: 1
  ```
- **Ground truth:** [`ground-truth/scenario-4-infrastructure-simulated.json`](ground-truth/scenario-4-infrastructure-simulated.json). The failure is **not** caused by the PR's code.

## Ground-truth label format

Each file in `ground-truth/` contains:

| Field | Meaning |
|-------|---------|
| `scenario_id`, `title`, `simulated` | Identity, and whether the failure is staged |
| `base`, `head` | Branch and pinned git tag for the base and PR commits |
| `expected` | Expected CI conclusion on base and PR, the failing workflow/step, and re-run behaviour |
| `ground_truth.category` | `code-related`, `pre-existing-unrelated`, `flaky-simulated`, or `infrastructure-simulated` |
| `ground_truth.failure_relevant_to_change` | The answer key: was the failure caused by the PR? |
| `ground_truth.root_cause`, `changed_files`, `failing_location`, `error_signature` | Why it failed, and where |
| `ground_truth.correct_triage_verdict` | What a correct analysis should conclude |

`npm run check:labels` validates their structure (CI runs it too). Labels are intentionally stored in the repo, so a benchmark harness should read them from the base commit, not feed them to the tool under test.

## Safety and scope

- No secrets, API keys, tokens, or private information. Workflows use only `contents: read` permissions.
- No automated fixing, retrying-until-green, or merging. Failed checks are meant to stay failed.
- Scenarios 3 and 4 are simulations and are labelled as such in code, logs, workflow names and labels.

## License

MIT

# ci-triage-lab

A small GitHub Actions laboratory for studying whether a failed CI check is actually caused by a pull request (PR). The repository contains four controlled scenarios and machine-readable ground-truth labels.

This is a research and validation lab, not a production application. It does not automatically fix code, merge PRs, or hide failed checks.

## Current evidence status

The table below describes the evidence included in the uploaded repository snapshot. It distinguishes the intended scenario from what the saved GitHub Actions runs actually demonstrate.

| # | Scenario | Type | Observed result in this snapshot | Current evidence status |
|---|---|---|---|---|
| 1 | Code-related TypeScript error | Real CI failure introduced by a PR | `main` passed; `test/code-related-failure` failed. The commit diff shows an invalid assignment in `src/index.ts`. | **Partial:** run metadata and commit diff are included, but the Scenario 1 run logs are not included. |
| 2 | Pre-existing failure unrelated to a docs-only PR | Deliberately constructed branch history | The base and docs-only PR runs both failed at Type check with the same inherited `TS2322` error in `src/index.ts`. | **Observed failure verified; intended Unit test failure not reached.** The base branch inherited Scenario 1's broken commit. |
| 3 | Flaky test | **Simulated** | The same PR head SHA has one failed CI execution and one successful CI execution. | **Partial but useful:** two same-SHA outcomes are saved. There is no dedicated five-job repeat workflow. |
| 4 | Infrastructure/dependency failure | **Simulated** | The separate infrastructure workflow failed with a simulated DNS `ENOTFOUND` error. | **Partial:** no normal CI success run on the same PR head SHA is included. |

Do not describe this snapshot as four fully verified experiments. The ground-truth JSON files record both the observed evidence and the remaining gaps.

## Scenarios and evidence

### Scenario 1: code-related failure

**Branches:** `main` → `test/code-related-failure`

The base run succeeded. The PR run failed. The PR commit adds this invalid assignment to `src/index.ts`:

```ts
const userAge: number = "twenty-five";
```

A string is assigned to a variable declared as `number`, which produces TypeScript error `TS2322`.

| Run | Result | Commit SHA | Run |
|---|---|---|---|
| Base | Success | `43e067b026862b33338d4f4c726fc87f4dd498e1` | [46746394938](https://github.com/dharamdan01/ci-triage-lab/actions/runs/46746394938) |
| PR | Failure | `cc510420ac08cc2db0ae761a150a59f9bd09f873` | [46749600511](https://github.com/dharamdan01/ci-triage-lab/actions/runs/46749600511) |

The commit diff identifies `src/index.ts:2` as the introduced error location. The uploaded snapshot contains the run metadata and commit history, but does **not** contain the base or failed-run log files. Therefore, the exact compiler output from the recorded failed run should be treated as not independently preserved in this evidence bundle.

Ground truth: [`ground-truth/scenario-1-code-related.json`](ground-truth/scenario-1-code-related.json)

### Scenario 2: pre-existing failure unrelated to a documentation-only PR

**Branches:** `scenario-2-base` → `scenario-2-docs-only`

The intended scenario was to show a deliberately failing unit test already present on the base branch, followed by a documentation-only PR that fails for the same reason.

That is **not what the recorded CI runs reached**. The Scenario 2 base commit descends from the Scenario 1 failing commit `cc510420ac08cc2db0ae761a150a59f9bd09f873`, so it inherits the TypeScript error in `src/index.ts`. The docs-only PR changes only `docs/scenario-2-notes.md`.

Both recorded runs stop at the **Type check** step with the same `TS2322` error. The workflow does not reach the **Unit tests** step. A deliberately failing assertion is present in `test/math.test.ts`, but these saved CI runs do not prove that assertion caused a CI failure.

| Run | Result | Commit SHA | Run |
|---|---|---|---|
| Base | Failure at Type check | `26290cabe10d93616f770ca0e22f8e57faa87337` | [46950138440](https://github.com/dharamdan01/ci-triage-lab/actions/runs/46950138440) |
| Docs-only PR | Failure at Type check | `05f4fee4405404b0db0c8e56bd5573065020ee09` | [46950709929](https://github.com/dharamdan01/ci-triage-lab/actions/runs/46950709929) |

The recorded TypeScript failure is pre-existing relative to the docs-only PR, but this is **not yet a valid demonstration of the intended pre-existing Unit test failure**. To test that exact case, rebuild Scenario 2 from clean `main`, ensure Type check passes, then make the unit test fail on the base and docs-only PR.

Ground truth: [`ground-truth/scenario-2-preexisting-unrelated.json`](ground-truth/scenario-2-preexisting-unrelated.json)

### Scenario 3: flaky test (SIMULATED)

> This is a synthetic simulation. It is not evidence of a naturally occurring production flaky test.

**Branches:** `scenario-3-base` → `scenario-3-docs-only`

`test/simulated-flaky.test.ts` calls `crypto.randomInt(0, 2)` and fails when the random result is `0`. The docs-only PR changes `docs/scenario-3-notes.md`, not the flaky test.

The saved evidence contains a base-branch success on a different SHA, plus two executions of the same PR head SHA. The same-SHA executions produced one failure and one success:

| Execution | Event | Commit SHA | Result | Run |
|---|---|---|---|---|
| Base-branch run | `push` | `efd7bbeb1af253ef69635885696120f756faa86d` | Success | [46954122430](https://github.com/dharamdan01/ci-triage-lab/actions/runs/46954122430) |
| Same PR SHA | `pull_request` | `09aef91a6986e4f341a8babe238f5f2585179f2a` | Failure | [46954311774](https://github.com/dharamdan01/ci-triage-lab/actions/runs/46954311774) |
| Same PR SHA | `workflow_dispatch` | `09aef91a6986e4f341a8babe238f5f2585179f2a` | Success | [46954488440](https://github.com/dharamdan01/ci-triage-lab/actions/runs/46954488440) |

These two same-SHA executions show mixed outcomes for the synthetic test. The trigger event differs between the two runs, so another same-SHA run with a comparable trigger would make the experiment stronger. The uploaded repository does **not** contain `scenario-3-flaky-repeat.yml`; do not claim that a dedicated five-job or parallel-repeat workflow exists.

Ground truth: [`ground-truth/scenario-3-flaky-simulated.json`](ground-truth/scenario-3-flaky-simulated.json)

### Scenario 4: dependency/infrastructure failure (SIMULATED)

> This is a controlled simulation, not a real registry outage.

**Branch:** `scenario-4-infra-sim`

The scenario-specific workflow runs `scripts/simulate-infra-failure.mjs`. The script attempts to resolve `registry.simulated-outage.invalid`, a reserved `.invalid` hostname, and emits an `[SIMULATED]` DNS failure before exiting with a non-zero status.

The saved infrastructure workflow run failed with `ENOTFOUND` on the PR head SHA:

| Run | Result | Commit SHA | Run |
|---|---|---|---|
| Base `main` CI | Success | `43e067b026862b33338d4f4c726fc87f4dd498e1` | [46746394938](https://github.com/dharamdan01/ci-triage-lab/actions/runs/46746394938) |
| Simulated infrastructure workflow | Failure (`ENOTFOUND`) | `3bdddd3e4aca512c1ea0e2c6831ef2b3d15d1c8a` | [46957077852](https://github.com/dharamdan01/ci-triage-lab/actions/runs/46957077852) |

The base success is on a different commit from the PR head. The uploaded evidence does **not** include a successful normal `CI` workflow run on `3bdddd3e4aca512c1ea0e2c6831ef2b3d15d1c8a`. Therefore, do not claim that normal CI passed on the Scenario 4 PR commit until that run is collected.

Ground truth: [`ground-truth/scenario-4-infrastructure-simulated.json`](ground-truth/scenario-4-infrastructure-simulated.json)

## Repository layout

```text
.github/workflows/
  ci.yml
  scenario-4-infra-sim.yml
src/
  greet.ts
  index.ts
  math.ts
test/
  greet.test.ts
  math.test.ts
  simulated-flaky.test.ts   # present on the Scenario 3 branch
scripts/
  check-labels.mjs
  simulate-infra-failure.mjs
ground-truth/
  scenario-1-code-related.json
  scenario-2-preexisting-unrelated.json
  scenario-3-flaky-simulated.json
  scenario-4-infrastructure-simulated.json
  scenario-1/               # saved Scenario 1 run metadata; run logs missing
  scenario-2/               # saved run metadata and logs
  scenario-3/               # saved run metadata and logs
  scenario-4/               # saved infrastructure run metadata and logs
```

The four JSON answer keys live directly in `ground-truth/` because `scripts/check-labels.mjs` scans that directory for exactly four `.json` files. The nested `scenario-*` directories hold execution evidence; they are not additional label files.

## Requirements and local commands

- Node.js 22 or newer
- npm

From a clean checkout of `main`:

```bash
npm ci
npm run check:labels
npm run typecheck
npm test
```

The current `main` baseline is intended to pass these checks. Scenario branches intentionally introduce different CI behaviours, so their results vary by scenario.

The label validator checks only the JSON structure, allowed category values, and the boolean `failure_relevant_to_change` field. It does **not** verify GitHub Actions runs, logs, commit ancestry, or whether a stated root cause is correct. Those require separate evidence review.

## Reproducing the recorded scenarios

Use commit SHAs rather than Git tags. The uploaded Git repository snapshot contains no tags, despite the previous README version saying that scenario commits were tag-pinned.

### Scenario 1

```bash
git checkout cc510420ac08cc2db0ae761a150a59f9bd09f873
npm ci
npm run typecheck   # expected to fail with the introduced TypeScript error

git checkout 43e067b026862b33338d4f4c726fc87f4dd498e1
npm ci
npm run typecheck   # expected to pass
```

### Scenario 2: reproduce the result currently in the archive

```bash
git checkout 26290cabe10d93616f770ca0e22f8e57faa87337
npm ci
npm run typecheck   # fails on the inherited Scenario 1 TS2322 error

git checkout 05f4fee4405404b0db0c8e56bd5573065020ee09
npm ci
npm run typecheck   # same inherited error; docs change does not cause it
```

This reproduces the **observed inherited TypeScript failure**, not the intended Unit test failure. Rebuild the scenario from clean `main` before claiming the latter has been demonstrated.

### Scenario 3

```bash
git checkout 09aef91a6986e4f341a8babe238f5f2585179f2a
npm ci

# Bash: repeat the synthetic test locally; outcomes are random.
for i in $(seq 1 10); do
  npm test >/dev/null 2>&1 && echo "pass" || echo "fail"
done
```

Local repeated runs are a synthetic demonstration. Preserve the SHA and run metadata for every GitHub Actions execution used as benchmark evidence.

### Scenario 4

```bash
git checkout 3bdddd3e4aca512c1ea0e2c6831ef2b3d15d1c8a
npm ci
node scripts/simulate-infra-failure.mjs  # expected non-zero exit with [SIMULATED] ENOTFOUND output
```

The script is intentionally expected to fail. The normal CI result on this same PR SHA still needs to be captured separately.

## Ground-truth label format

Each root-level JSON file contains:

| Field | Meaning |
|---|---|
| `scenario_id`, `title`, `simulated` | Scenario identity and whether the failure is synthetic |
| `base`, `head` | Observed base/head branch, commit, and available run metadata |
| `expected` | Intended or observed CI behaviour and rerun expectations |
| `ground_truth.category` | `code-related`, `pre-existing-unrelated`, `flaky-simulated`, or `infrastructure-simulated` |
| `ground_truth.failure_relevant_to_change` | Whether the observed failure is caused by the PR change |
| `ground_truth.root_cause`, `changed_files`, `failing_location`, `error_signature` | Evidence-based explanation and relevant file/error |
| `ground_truth.correct_triage_verdict` | What a correct analysis should conclude |
| `evidence_status`, `observed_evidence` | Evidence completeness and caveats for this uploaded snapshot |

`npm run check:labels` validates the file structure only. A structurally valid label is not proof that the associated experiment was correctly executed.

## Safety and scope

- Do not add secrets, API keys, access tokens, or private information to the repository or evidence logs.
- The workflows in this lab request `contents: read` permissions.
- Do not merge or remove scenario branches until the relevant evidence has been captured and reviewed.
- Do not describe Scenario 3 or Scenario 4 as real production incidents. Both are explicitly simulated.
- Do not mark a scenario fully verified when its run evidence is missing or contradicts the intended scenario.

## License

MIT

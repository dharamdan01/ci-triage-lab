# CI Triage Lab

[![CI](https://github.com/dharamdan01/ci-triage-lab/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/dharamdan01/ci-triage-lab/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

**A controlled, evidence-backed GitHub Actions testbed for one question: did this pull request cause the CI failure, or did it expose a problem that already existed or came from somewhere else?**

Repository: <https://github.com/dharamdan01/ci-triage-lab>

> **Project status: experimental research and validation lab.** CI Triage Lab is a collection of controlled scenarios and ground-truth evidence. It is not yet an automated CI-triage product, and it does not diagnose arbitrary repositories. It does not fix code, merge pull requests, suppress failed checks, or retry jobs until they pass.

## The problem

A failed CI check tells a team that a workflow did not pass. By itself, it does not establish why it failed or whether the pull request caused it.

A failure can be:

- **PR-related:** the change introduced a type error, test regression, or another defect.
- **Pre-existing:** the same failure was already present on the target branch before the pull request.
- **Flaky:** the same code revision produces different outcomes across executions.
- **Infrastructure-related:** a dependency, service, network, or runner problem causes a failure unrelated to the code change.

These cases can look similar in a red CI status, but they call for different responses. Treating every failed check as a regression can waste maintainer time and incorrectly blame contributors. Treating every failure as transient can hide real defects.

This repository creates small, inspectable experiments where the intended cause is known. The purpose is to make it possible to test whether a CI failure-relevance analysis approach reaches the right conclusion from the available evidence.

## What this repository provides

- Four controlled CI scenarios covering code-related, pre-existing, flaky, and infrastructure-style failures.
- GitHub Actions runs tied to specific commit SHAs.
- Machine-readable JSON labels describing the expected category and whether the failure is relevant to the pull-request change.
- Scenario notes and reproduction instructions that distinguish observed results from intended results.
- Explicit simulation labels for scenarios that do not represent real production incidents.

The TypeScript application code is intentionally small. The main subject of the lab is the relationship between the changed files, commit history, workflow results, failing steps, and rerun outcomes.

## Scenario overview

Evidence below was checked against the repository and GitHub Actions on **December 6, 2026**. Some scenario pull requests are intentionally left open so their runs and diffs remain inspectable. Open pull requests are experiment fixtures, not claims of merged upstream contributions.

| # | Scenario | Real or simulated | Observed CI evidence | What the evidence supports |
|---|---|---|---|---|
| 1 | PR introduces a TypeScript error | Real, deliberately introduced | Base CI passes; PR CI fails at **Type check** | The changed code causes the recorded failure |
| 2 | Documentation-only PR inherits a failing unit test | Real, deliberately introduced | Clean base and docs-only PR both pass **Type check** and fail at **Unit tests** | The failure exists before the docs-only change |
| 3 | Flaky test | **Simulated** | Same PR head SHA has one failed and one successful CI execution | The synthetic test can produce different outcomes without a code change |
| 4 | Dependency / infrastructure failure | **Simulated** | Normal CI passes and a separate simulated infrastructure workflow fails on the same head SHA | The simulated network failure is separate from the PR code checks |

### Scenario 1: PR-introduced code failure

**Question:** Does a CI failure belong to the pull request when the pull request introduces a type error?

The base `main` commit passed CI. The scenario PR adds an invalid assignment in `src/index.ts`:

```ts
const userAge: number = "twenty-five";
```

The string value is not assignable to the declared `number` type. The recorded PR workflow fails at the **Type check** step, while the base workflow passes.

| Evidence | Commit | Result |
|---|---|---|
| [Base CI run #46746394938](https://github.com/dharamdan01/ci-triage-lab/actions/runs/46746394938) | `43e067b026862b33338d4f4c726fc87f4dd498e1` | Passed |
| [PR CI run #46749600511](https://github.com/dharamdan01/ci-triage-lab/actions/runs/46749600511) | `cc510420ac08cc2db0ae761a150a59f9bd09f873` | Failed at Type check |
| [Scenario PR #1](https://github.com/dharamdan01/ci-triage-lab/pull/1) | `test/code-related-failure` | Open experiment PR |

**Ground-truth verdict:** the failure is relevant to the PR. The invalid assignment is in the PR's changed code.

**Evidence limitation:** the root-level Scenario 1 JSON records the run metadata and commit-diff evidence, but notes that the detailed failed-run log was not included in the archived evidence bundle. The GitHub Actions run remains linked above for inspection. The exact compiler error should not be described as independently preserved in the local evidence bundle until that log is archived.

### Scenario 2: pre-existing failure unrelated to a documentation-only PR

**Question:** Should a documentation-only pull request be blamed when the target branch already has a failing test?

The corrected experiment uses a clean base branch with a deliberately failing test in `test/preexisting.test.ts`. The test asserts that `add(2, 2)` equals `5`. The documentation-only PR adds `docs/scenario-2-notes.md` and does not change the failing test or application code.

The recorded base and PR runs both pass **Type check** and fail at **Unit tests**:

| Evidence | Commit | Type check | Unit tests |
|---|---|---|---|
| [Clean base CI run #46964582556](https://github.com/dharamdan01/ci-triage-lab/actions/runs/46964582556) | `38ba69228db93cdf430a26489d04386aef266c21` | Passed | Failed |
| [Docs-only PR CI run #46964796654](https://github.com/dharamdan01/ci-triage-lab/actions/runs/46964796654) | `31aad84482960e546c6a0e3ab513583af33998fb` | Passed | Failed |
| [Corrected Scenario 2 PR #5](https://github.com/dharamdan01/ci-triage-lab/pull/5) | `scenario-2-clean-docs-only` | Docs-only change | Open experiment PR |

The PR diff contains only `docs/scenario-2-notes.md`. The base branch's CI failure predates that change, and the same CI stage fails on the documentation-only PR.

**Ground-truth verdict:** the observed failure is pre-existing and is not caused by the documentation change.

**Evidence status:** GitHub Actions job metadata confirms that Type check passes and Unit tests fails on both commits. The corrected experiment is in open PR #5 and has not yet been merged into `main`.

**Superseded attempt:** the older Scenario 2 attempt in [PR #2](https://github.com/dharamdan01/ci-triage-lab/pull/2) inherited Scenario 1's TypeScript error and did not reach Unit tests. Do not use that older attempt as evidence for the pre-existing unit-test scenario.

### Scenario 3: flaky test (simulated)

> **Simulation only.** This scenario does not represent a naturally occurring production flaky test.

`test/simulated-flaky.test.ts` uses `crypto.randomInt(0, 2)` and intentionally fails for one of the two possible outcomes. The documentation-only PR does not change the test. Two CI executions of the same PR head SHA produced different outcomes:

| Evidence | Event | Commit | Result |
|---|---|---|---|
| [Same-SHA CI run #46954311774](https://github.com/dharamdan01/ci-triage-lab/actions/runs/46954311774) | `pull_request` | `09aef91a6986e4f341a8babe238f5f2585179f2a` | Failed at Unit tests |
| [Same-SHA CI run #46954488440](https://github.com/dharamdan01/ci-triage-lab/actions/runs/46954488440) | `workflow_dispatch` | `09aef91a6986e4f341a8babe238f5f2585179f2a` | Passed |
| [Scenario PR #3](https://github.com/dharamdan01/ci-triage-lab/pull/3) | `scenario-3-docs-only` | Same head SHA | Open experiment PR |

**Ground-truth verdict:** the synthetic failure is not caused by the documentation change. The same code revision has both a failed and a successful run.

**Evidence limitation:** the two runs use different trigger events. They demonstrate mixed outcomes on the same commit, but a stronger experiment would collect more repeats under the same trigger and environment. There is no dedicated five-job repeat workflow in the current repository; do not claim one exists.

### Scenario 4: dependency / infrastructure failure (simulated)

> **Simulation only.** This is not a real registry outage or third-party service incident.

The scenario workflow calls `scripts/simulate-infra-failure.mjs`, which performs a DNS lookup for `registry.simulated-outage.invalid`. The reserved `.invalid` hostname is used to create a deterministic, harmless DNS failure. The script marks its output `[SIMULATED]` and exits non-zero.

The key comparison is on the **same PR head SHA**. Normal CI passes, while the separate infrastructure-simulation workflow fails at its deliberately failing dependency step:

| Evidence | Commit | Result |
|---|---|---|
| [Normal CI run #46957078079](https://github.com/dharamdan01/ci-triage-lab/actions/runs/46957078079) | `3bdddd3e4aca512c1ea0e2c6831ef2b3d15d1c8a` | Passed, including type check and unit tests |
| [Simulated infrastructure run #46957077852](https://github.com/dharamdan01/ci-triage-lab/actions/runs/46957077852) | `3bdddd3e4aca512c1ea0e2c6831ef2b3d15d1c8a` | Failed at `[SIMULATED] download artifact from unreachable registry` |
| [Scenario PR #4](https://github.com/dharamdan01/ci-triage-lab/pull/4) | `scenario-4-infra-sim` | Open experiment PR |

**Ground-truth verdict:** the simulated infrastructure failure is separate from the PR's code. The normal CI workflow passes on the same head SHA.

## Reproducing the experiments

### Requirements

- Node.js 22 or newer
- npm
- Git

### Validate the default branch

From a clean checkout of `main`:

```bash
npm ci
npm run check:labels
npm run typecheck
npm test
```

The current `main` CI workflow runs the test script (which builds the TypeScript project and runs the Jest suite) and uploads test results. `npm run check:labels` and `npm run typecheck` are separate local validation commands in the current default branch. Scenario branches use their own workflow revisions and intentionally introduce failures, so their results are expected to differ from `main`.

### Scenario 1: introduced TypeScript failure

```bash
git checkout cc510420ac08cc2db0ae761a150a59f9bd09f873
npm ci
npm run typecheck   # expected to fail

git checkout 43e067b026862b33338d4f4c726fc87f4dd498e1
npm ci
npm run typecheck   # expected to pass
```

### Scenario 2: pre-existing unit-test failure

The corrected experiment is currently available on the Scenario 2 branches and open PR #5:

```bash
git fetch origin scenario-2-clean-base scenario-2-clean-docs-only

git checkout 38ba69228db93cdf430a26489d04386aef266c21
npm ci
npm run typecheck   # expected to pass
npm test            # expected to fail at the pre-existing test

git checkout 31aad84482960e546c6a0e3ab513583af33998fb
npm ci
npm run typecheck   # expected to pass
npm test            # expected to fail at the same pre-existing test
```

### Scenario 3: simulated flaky test

Inspect the same-SHA workflow runs linked in the Scenario 3 section. The test uses a random outcome, so repeated local executions may differ. Keep the commit SHA and trigger type with every recorded run; do not treat one pass/fail pair as a statistical reliability measurement.

### Scenario 4: simulated infrastructure failure

On the Scenario 4 commit:

```bash
git checkout 3bdddd3e4aca512c1ea0e2c6831ef2b3d15d1c8a
npm ci
node scripts/simulate-infra-failure.mjs
```

The script is expected to print `[SIMULATED]` DNS failure information and exit non-zero. Compare this separate workflow with the passing normal CI run on the same SHA linked above.

## Ground-truth labels and evidence quality

The four JSON files in [`ground-truth/`](ground-truth/) describe the scenarios and provide machine-readable labels. The Scenario 2 and Scenario 4 files supplied with this README update synchronize the answer keys with the corrected clean-base experiment and the same-head-SHA infrastructure comparison. The expected category values are:

- `code-related`
- `pre-existing-unrelated`
- `flaky-simulated`
- `infrastructure-simulated`

The labels include the scenario identity, base and head information, expected behaviour, failure relevance, root-cause explanation, and evidence notes. They are useful as answer keys for evaluating a failure-relevance analysis approach.

Run the structural validator with:

```bash
npm run check:labels
```

**Important limitation:** the validator checks JSON structure, allowed category values, and the boolean `failure_relevant_to_change` field. It does not independently verify GitHub Actions results, log contents, commit ancestry, or whether a root-cause statement is correct. Those require separate review of the linked commits, PR diffs, workflow runs, and logs.

For a fair evaluation, keep the answer-key labels separate from the input given to the system being tested. A tool should receive the evidence it would normally have access to, not the ground-truth verdict it is supposed to predict.

## Current limitations and next validation work

This repository is an early-stage testbed. The current evidence should not be presented as a production benchmark or as proof that an automated triage system is accurate.

The next work is to:

1. Preserve complete run logs and commit-diff evidence alongside each scenario's JSON label, especially the missing Scenario 1 failed-run log.
2. Repeat the flaky scenario under the same trigger and environment, and record enough runs to characterize its observed variability.
3. Add an evidence checker that can compare label references with run IDs, commit SHAs, changed files, and recorded workflow conclusions.
4. Add new scenarios only when their expected cause, observed workflow result, and evidence bundle can be independently checked.

Contributions that improve scenario isolation, evidence quality, reproducibility, and documentation are welcome. Please include the relevant commit SHA, workflow run links, changed-file information, and any limitations in a contribution so that the result can be reviewed.

## Safety and scope

- Do not commit API keys, access tokens, secrets, or private data to the repository or workflow logs.
- Declare the minimum required GitHub Actions permissions explicitly in each workflow. The Scenario 4 simulation workflow declares `contents: read`; review the permissions of each workflow independently.
- The scenario workflows intentionally preserve failing checks. Do not hide failures with `continue-on-error`, automatic fixing, or retry-until-green behaviour.
- Scenarios 3 and 4 must remain clearly labelled as simulations in code, workflow names, logs, and documentation.
- Do not call a scenario fully verified when its evidence is missing, contradictory, or tied to a different commit.

## License

This project is licensed under the MIT License. See [`LICENSE`](LICENSE).

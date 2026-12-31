---
quick_id: 261229-gw2
title: Build the rulings D-332 and D-333
subsystem: infra
tags: [ci, github-actions, windows, betterleaks, deploy, workflow-dispatch]
status: complete
actuals:
  tokens: 600
  tasks: 2
  commits: 4
commits: 4
plan_head_before: ea77bdbd43ce590b8d8b4e00aee3c96e7a9f9f9e
plan_head_after: e3b2773087328d2db55b05deacc63ef094660776
key-files:
  created: []
  modified:
    - .github/workflows/ci.yml
    - .github/workflows/deploy.yml
    - tools/gates/workflow-content.test.mjs
key-decisions:
  - "The start of the program is a step of its own, so the install line stays the same as in the deploy"
  - "The scanner rule allows one exact line: that install line, in the job published-app of ci.yml"
requirements-completed: []
completed: 2026-12-29
created: "2026-12-29T11:33:00-06:00"
updated: "2026-12-29T11:33:29-06:00"
---

# Quick 261229-gw2: Build the rulings D-332 and D-333 Summary

**The Windows job of CI now installs and starts betterleaks, and the Run window of the deploy has plain words for its first two fields. Neither has run on GitHub yet.**

## What changed

- `ci.yml`, job `published-app`: right after the checkout, `bash tools/get-tools.sh betterleaks`, then `tools/bin/betterleaks version`. Both use `shell: bash`. The install script does not start the program itself, so the second step does.
- `deploy.yml`: `action` says "What to do". `sha` says "Full commit id of main (for deploy only)". Names, choices and defaults are the same.
- `workflow-content.test.mjs`: the two lists, one narrow exception in the scanner rule, two named tests and three planted mistakes.

The three planted mistakes are: the install line in another CI job, gitleaks taken out of the `web` job, and another single scanner in the Windows job.

## Commits

1. `2e43e17` test: the Windows job of CI must install betterleaks (D-332)
2. `40635c0` ci: the Windows job of CI installs betterleaks (D-332)
3. `07ed9b8` test: the Run window of the deploy must have plain words (D-333)
4. `e3b2773` ci: plain words in the Run window of the deploy (D-333)

## TDD record

| Named test | Seen before the change | Evidence check |
|---|---|---|
| `D-332: the Windows job of CI installs betterleaks with the lines of the deploy` | the job installed nothing | `RED_EVIDENCE_OK` |
| `D-333: each field of the Run window has plain words` | only the tick box had words | `RED_EVIDENCE_OK` |

Each named test ran and failed on its own assertion, for the planned reason. The list test failed too in both cases.

The evidence check refused the first two records of task 1 as unreadable. Their target was the list test, whose very large diff it cannot read. The named test was added for this.

## Checks run

All on the owner's PC, with Node 24.21.0. The busy check before the full run showed nothing.

| Check | Result |
|---|---|
| All script tests with the no-skips reporter, as CI runs them | 1670 passed, 0 failed, 0 skipped, exit 0 |
| `workflow-content.test.mjs` alone | 172 passed, 0 failed |
| `node tools/gates/workflow-rules.mjs` | exit 0 |
| `hidden-files.mjs --range`, `scan-text.mjs --range` with both scanners, `commit-titles.mjs` | passed on the four commits |
| `tools/bin/betterleaks version` | 1.10.1 |

## Not run

- `actionlint` and `zizmor`. The project installs them for Linux only. They run on the pull request.
- The new Windows steps on GitHub. Nothing was started or pushed.
- Lint rule checks, format check, client, server and browser suites. They do not cover the changed files.

## Deviations from the plan

None in scope. One named test was added per task, and one planted mistake beyond the two asked for.

## Open for the owner

**Plan 03-35 as written would not push this change.** It says to push "exactly the last commit of wave 4 by its id". Wave 4 ended with plan 03-17 (`7fd824a`), which is older than these commits. So the Windows install would not be tried by the early push, although D-332 wants it proven there.

- **A (recommended):** change 03-35 to push the newest commit of the branch that passed the checks on this PC and holds D-332.
- **B:** keep 03-35 as written. The install is then first tried by a later push, before the merge of plan 03-32.

The job `published-app` runs in full mode only. 03-35 opens its pull request as ready, so it runs there.

## Known stubs

None.

## Self-Check: PASSED

The summary and the four commits were found. The commit count of 4 was measured with `git rev-list --count`.

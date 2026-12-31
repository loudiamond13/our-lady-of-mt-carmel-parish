---
phase: 03-design-system-shells-and-early-deploy
plan: "05"
subsystem: infra
tags: [github-environments, repo-settings, deploy, node-test]

requires:
  - phase: 01-core-gates
    provides: the settings script with --plan, --apply and --check
provides:
  - "Two planned steps: the environment production, and main as its one branch"
  - "--check says in plain words what would let another run reach the host login"
affects: [03-17 deploy workflow, 03-32 first deploy]

actuals:
  tokens: 3000
  tasks: 2
  commits: 4

commits: 4
plan_head_before: ccc0ae673d1ad147e430726dd673074798f5b44c
plan_head_after: 4796e24ed69be3cd02a69f7a03e462e79cb1137a

tech-stack:
  added: []
  patterns:
    - "A step with addsTo is sent only when the list on GitHub is empty"
    - "A missing setting is reported once, and what belongs to it is skipped"

key-files:
  created: []
  modified:
    - tools/repo-settings/settings.json
    - tools/repo-settings/repo-settings.mjs
    - tools/repo-settings/repo-settings.test.mjs

key-decisions:
  - "--apply adds main only to an empty list. With any other branch or tag rule it names it and stops, and removes and adds nothing"
  - "The script does not list secret names. The plan allows it but does not ask for it, and the names are fixed later"
  - "The expected answers follow GitHub's published API description. Plan 32 proves them against the real answer"

patterns-established:
  - "Entries of a list are told apart by name first, then type"

requirements-completed: []

coverage:
  - id: D1
    description: "--plan lists the two new steps and sends nothing"
    requirement: DEP-05
    verification:
      - kind: unit
        ref: "tools/repo-settings/repo-settings.test.mjs#--plan prints every call in order and calls nothing"
        status: pass
    human_judgment: false
  - id: D2
    description: "--apply creates the environment and adds main once, and leaves a list that differs alone"
    requirement: DEP-05
    verification:
      - kind: unit
        ref: "tools/repo-settings/repo-settings.test.mjs#D-303: --apply does not add main when it is on the list already"
        status: pass
      - kind: unit
        ref: "tools/repo-settings/repo-settings.test.mjs#D-303: --apply reports any other branch or tag rule, and neither removes nor adds one"
        status: pass
    human_judgment: false
  - id: D3
    description: "--check reports a missing environment, all branches, tag rules, a second branch, a reviewer and a wait"
    requirement: DEP-05
    verification:
      - kind: unit
        ref: "tools/repo-settings/repo-settings.test.mjs#D-303: before the environment exists, --check reports one plain difference and reads the rest"
        status: pass
      - kind: unit
        ref: "tools/repo-settings/repo-settings.test.mjs#D-303: --check reports each way in which another run could get the login"
        status: pass
    human_judgment: false
  - id: D4
    description: "The environment on the real GitHub is as planned after the owner applies it"
    requirement: DEP-05
    verification: []
    human_judgment: true
    rationale: "Only the owner runs --apply, in Plan 32. Until then only the missing environment was seen on GitHub"

duration: 5min
completed: 2026-12-27
status: complete
created: "2026-12-27T20:49:30-06:00"
updated: "2026-12-27T20:49:30-06:00"
---

# Phase 3 Plan 05: The production environment in the settings script Summary

**The settings script can now create the GitHub environment `production`, limit it to `main`, and check it before and after it exists. Nothing on GitHub was changed.**

## Performance

- **Duration:** about 5 min
- **Completed:** 2026-12-27
- **Tasks:** 2
- **Files modified:** 3

## Accomplishments

- Two new steps: the environment with no reviewers and no wait, and `main` as its only branch.
- `--apply` adds `main` only to an empty list. It never removes a branch or tag rule.
- `--check` reports a missing environment as one difference. It also reports all branches, protected branches only, a tag rule, a second branch, a reviewer and a waiting time.
- No call asks GitHub for a secret. A test holds that.

## Task Commits

1. **Task 1: Two steps for the environment**
   - `7891f2f` (test): the failing tests
   - `1a64091` (feat): the two steps
2. **Task 2: The check before and after the environment exists**
   - `ce5fb11` (test): the failing tests
   - `4796e24` (feat): the check

## Checks run

| Check | Result |
|---|---|
| Task 1 tests before the code | 134 tests, 10 failed |
| Task 2 tests before the code | 137 tests, 2 failed |
| `node --test "tools/repo-settings/**/*.test.mjs"` | 137 pass, 0 fail, 0 skipped |
| `node --test ... "tools/**/*.test.mjs"` with the no-skips reporter, as the pipeline runs it | 1422 pass, 0 fail, 0 skipped |
| `repo-settings.mjs --plan` | exit 0, steps 11 and 12 are the new ones |
| `repo-settings.mjs --check` on the real repo (reads only) | exit 1, "Differences from the plan: 1": the environment production is not there. The other 11 steps that were checked are as planned |

The busy check before the full tool test run showed no listener on the project ports and only idle editor helpers.

## TDD Gate Compliance

Each task has its `test(03-05)` commit before its `feat(03-05)` commit. One test, "no option asks GitHub for a secret", passed from the start. It guards a rule that already held.

## Decisions Made

- With another branch or tag rule on the list, `--apply` stops with exit 1. It does not add `main` beside it. This follows the rule step, which also changes nothing that differs.
- Secret names are not listed. The plan allows it but does not require it.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## Next Phase Readiness

Plan 32 applies the settings and runs `--check` against the real answer. Three things rest on GitHub's published description and are not proven yet:

- A listed branch carries `"type": "branch"`. One example in the description leaves it out. If the real answer does too, `--check` reports "type: missing".
- A wait of 0 minutes adds no waiting rule to the answer.
- A second `--apply` keeps `main` on the list.

Also good to know:

- `--apply` sends the whole environment body. A reviewer or wait added by hand on GitHub would be removed by the next `--apply`.
- GitHub's "administrators can bypass" box is not set or checked. It is not part of the described call.
- Until these files are on `main`, `--update-rule` refuses to run from this branch (D-235). That is as designed.
- DEP-05 stays open. It is finished when the environment exists.

## User Setup Required

None in this plan. The owner creates the environment and types the secrets in Plan 32.

## Self-Check: PASSED

The four commits and the files named above were found.

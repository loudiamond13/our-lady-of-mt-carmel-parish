---
phase: 02-extra-gates
plan: "16"
subsystem: infra
tags: [repo-settings, github, ruleset, codeql]
created: "2026-12-24T22:18:40-06:00"
updated: "2026-12-24T22:18:40-06:00"

requires:
  - phase: 02-extra-gates
    provides: The settings tool and the planned rule, in use on GitHub since Plan 12
provides:
  - "The mode `--update-rule`: shows both rules, refuses a rule that blocks or weakens `main`, and changes it only after a typed yes"
affects: [02-24, 02-25, 02-27, 02-28]

actuals:
  tokens: 7485
  tasks: 2
  commits: 5
commits: 5
plan_head_before: a1ffb47a54aef01e8b21fa1ef9e5dc8a10fd9fc2
plan_head_after: 863bdbf1bab09152078a1f7c7e667f4139919115

tech-stack:
  added: []
  patterns:
    - "A step that changes GitHub reads, shows, asks at a terminal, reads again, sends one call and reads back"

key-files:
  created: []
  modified:
    - tools/repo-settings/repo-settings.mjs
    - tools/repo-settings/repo-settings.test.mjs

key-decisions:
  - "A required check counts as kept only with the same name and the same app"
  - "The mode refuses when the planned rule or the rule on GitHub is not active, and when the planned rule has no bypass list"
  - "A change that was sent but could not be proven ends with 1 or 2, never with 0"

patterns-established:
  - "Only the last lines of a tool read the terminal, so tests give their own ask and isTerminal"

requirements-completed: []

coverage:
  - id: D1
    description: "`--update-rule` shows the required checks of both rules and each other difference, and refuses a rule that would block or weaken `main`"
    requirement: CI-09
    verification:
      - kind: unit
        ref: "node --test \"tools/repo-settings/**/*.test.mjs\" (79 of 79)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Only a typed yes in a terminal sends one call, after a second read, and the rule is read back"
    requirement: CI-09
    verification:
      - kind: unit
        ref: "tools/repo-settings/repo-settings.test.mjs#--update-rule changes the rule with one call after a typed yes, and reads it back"
        status: pass
    human_judgment: false
  - id: D3
    description: "The question in a real terminal and the call against real GitHub"
    requirement: CI-09
    verification: []
    human_judgment: true
    rationale: "Nothing was sent to GitHub and nothing read the keyboard. Plan 02-27 runs the mode with the owner."

duration: 12min
completed: 2026-12-24
status: complete
---

# Phase 2 Plan 16: A tested step that changes the rule on main Summary

**The settings tool has a new mode, `--update-rule`. It shows the old and the new rule, refuses to lock or loosen `main`, and changes the rule only after the owner types yes (D-139).**

## Performance

- **Duration:** about 12 min
- **Started:** 2026-12-24T22:06:20-06:00
- **Completed:** 2026-12-24T22:18:40-06:00
- **Tasks:** 2 of 2
- **Files modified:** 2

## Accomplishments

- The mode prints the required checks on GitHub, the planned ones and each other difference.
- It ends with 1 and sends nothing when the planned rule takes a required check away, names someone who may bypass, or is not active. The same when the rule on GitHub is not active, is missing, or is not the only rule set.
- A new required check must have a completed run from its app on the newest commit of `main`. A failed run counts.
- It asks `Type yes to change the rule on main`. Only `yes` sends one PUT with the whole planned rule. No option skips the question.
- It reads the rule again before the change and reads it back after it.
- `--apply` still never changes a rule that exists (D-65).

## Task Commits

1. **Task 1: Show both rules and refuse** - `c561ac8` (test), `fc7d991` (feat)
2. **Task 2: Ask, change and read back** - `cbff243` (test), `a6fa316` (feat)
3. **Follow-up to a test** - `863bdbf` (test)

## TDD Gate Compliance

Each test commit comes before its code commit.

| Task | Red run | Classifier | Green |
|------|---------|------------|-------|
| 1 | 61 tests, 27 failed | `RED_EVIDENCE_OK` | 61 of 61 |
| 2 | 79 tests, 18 failed | `RED_EVIDENCE_OK` | 79 of 79 |

In the red run of Task 2 the test of `--apply` passed already. It guards a behavior that existed.

## Verification

All on the final commit `863bdbf`:

| Check | Result |
|-------|--------|
| `node --test "tools/repo-settings/**/*.test.mjs"` | 79 tests, 79 pass, 0 fail, 0 skipped |
| `node --test "tools/**/*.test.mjs"` with `no-skips.mjs` | exit 0, 998 tests, 998 pass, 0 fail, 0 skipped |
| `node tools/repo-settings/repo-settings.mjs --plan` | exit 0, names `--update-rule` |
| `node tools/gates/workflow-rules.mjs` | exit 0 |

More checks of the tests, on scratch copies and never on the real file. Each of these nine guards was broken in turn, and each time at least one test failed: the terminal check, the exact `yes`, the second read, the removed check refusal, the bypass refusal, the need for a run, the need for a completed run, the read back and the count of rule sets. These runs were on the code of `a6fa316`.

A second scratch copy added `codeql result` to `ruleset.json`, as Plan 02-28 will. Only the old test "the planned rule needs both checks" failed, and that plan changes it.

## Decisions Made

The plan settled the behavior. Three readings were needed, each on the stricter side:

- "The enforcement is not active" is checked for both the planned rule and the rule on GitHub.
- A planned rule with no bypass list is refused.
- A required check that moves to another app counts as taken away.

## Deviations from Plan

- Task 1 already added `--update-rule` to `modes`, because its tests run the mode. At that commit it sent nothing. Task 2 made it async.
- One test was added that the plan did not name. It runs the whole command with no terminal and a stand-in `gh`, on top of the guard that keeps the real `gh` from starting. It proves the last lines of the file end with 2 and ask nothing.
- One extra test commit: that test removed a check by its place in the list, which would have broken in Plan 02-28.
- The test helpers changed a little (the fake can answer in turn, the command helper takes a stand-in), and the test of unknown options got four more inputs. The other old tests are unchanged.

**Total deviations:** none of the Rule 1 to 4 kind. **Impact:** no scope added to the tool.

## Proposals for the owner (not built, no ruling)

The mode refuses only what the plan names. These other changes that loosen `main` are shown as differences, and a typed yes accepts them:

- another branch condition, which could leave `main` without any check,
- a dropped rule (deletion, forced push, pull request),
- one more merge method, or the up to date rule turned off.

Options: (1, recommended) also refuse a changed branch condition and a dropped rule, because either can undo the protection while the list of checks looks the same. (2) Keep it as it is, since the owner sees each difference before the yes.

## Not proven

- Nothing was sent to GitHub. The shapes of its answers for the newest commit, the check runs and the rule change come from the fake only.
- The question was never asked in a real terminal. Ctrl+C was not tried.
- Whether real GitHub gives the same rule twice, field for field. If not, the mode refuses and changes nothing.
- A setting that only GitHub has, and the planned rule does not name, is not shown. The change can set it back to GitHub's default.

## Issues Encountered

A script test run of the planner was active, so the full run waited about half a minute.

## Known Stubs

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Next is Plan 02-24. It needs the owner.
- Plan 02-27: the only difference will read `different: ...required_status_checks: missing "codeql result"`. "missing" means that GitHub does not have it yet.
- CI-09 stays open. Plans 02-24 to 02-28 still cover it.

## Self-Check: PASSED

- Both changed files exist, and `ruleset.json` is unchanged.
- `c561ac8`, `fc7d991`, `cbff243`, `a6fa316` and `863bdbf` are in the history of the branch.

---
*Phase: 02-extra-gates*
*Completed: 2026-12-24*

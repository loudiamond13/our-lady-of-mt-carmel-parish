---
phase: 02-extra-gates
plan: "32"
subsystem: testing
tags: [zap, codeql, accepted-findings, sarif, node-test]
created: "2026-12-25T20:03:34-06:00"
updated: "2026-12-25T20:03:34-06:00"

requires:
  - phase: 02-extra-gates
    provides: "The findings gate for ZAP and CodeQL, and its accepted list"
provides:
  - "A ZAP entry names the exact warning in `alert`, and a CodeQL entry the exact `line` and `column`"
  - "`scannedSite`, and a check that the ZAP report is about it and that ZAP ended with 0"
  - "One yes or no line of the CodeQL check for D-177"
affects: ["02-33", "02-26"]

actuals:
  tokens: 11047
  tasks: 3
  commits: 7

commits: 7
plan_head_before: 89a335438f11948e9fcf67000362ed1315aff86d
plan_head_after: eb49ef02958ed59313b4dee6157b1250171c6c80

tech-stack:
  added: []
  patterns:
    - "A finding of another origin keeps the origin as its place, so no entry, which starts with /, can cover it"

key-files:
  created: []
  modified:
    - tools/gates/findings.mjs
    - tools/gates/findings.test.mjs

key-decisions:
  - "Only a missing CodeQL column counts as column 1. A column that is null or a text blocks"
  - "The SARIF results are sorted by rule and then by warning, as numbers"

requirements-completed: []

coverage:
  - id: D1
    description: "An accepted ZAP entry covers only the exact warning it names (D-205)"
    requirement: "CI-10"
    verification:
      - kind: unit
        ref: "node --test tools/gates/findings.test.mjs"
        status: pass
    human_judgment: false
  - id: D2
    description: "Only a report that names our site, from a ZAP run that ended with 0, can pass (D-205)"
    requirement: "CI-10"
    verification:
      - kind: unit
        ref: "node --test tools/gates/findings.test.mjs"
        status: pass
    human_judgment: false
  - id: D3
    description: "An accepted CodeQL entry holds for one result at one file, line and column (D-206)"
    requirement: "CI-09"
    verification:
      - kind: unit
        ref: "node --test tools/gates/findings.test.mjs tools/gates/workflow-content.test.mjs"
        status: pass
    human_judgment: false
  - id: D4
    description: "A real report of the pinned ZAP names our site and numbers each warning in `alertRef`"
    requirement: "CI-10"
    verification: []
    human_judgment: true
    rationale: "No ZAP and no Docker run here. The first real scan on GitHub shows it. Without alertRef the check ends with 2"

duration: 8min
completed: 2026-12-25
status: complete
---

# Phase 2 Plan 32: An accepted finding covers only what was approved Summary

**An accepted ZAP finding is tied to the exact warning and an accepted CodeQL finding to its line and column, and only a whole ZAP report about our site can pass**

## Performance

- **Duration:** about 8 min after the reading
- **Started:** 2026-12-26T01:56:25Z
- **Completed:** 2026-12-26T02:03:34Z
- **Tasks:** 3
- **Files modified:** 2

## Accomplishments

- A ZAP entry has the new field `alert`, such as `90001` or `90001-2`. Two warnings of one rule on one path are two findings, and each has its own SARIF result (`zap-90001-2`).
- The ZAP check ends with 2 when the report does not name `https://127.0.0.1:7218`, and for every ZAP exit code but 0.
- A warning on another origin always blocks. Its origin and path are its place, so they are also in the SARIF file for the Security tab.
- A CodeQL entry has `line` and `column` and covers one result. The field `count` is gone.
- The CodeQL check prints one more line: `CodeQL: every run says whether it succeeded: yes` or `no`. It changes no exit code.
- `tools/accepted-findings.json` is still `[]` (D-204).

## Task Commits

1. **Task 1: An accepted ZAP entry names the exact warning** - `dd88d60` (test), `a944c37` (fix)
2. **Task 2: Only a whole report about our site counts** - `b47a388` (test), `6113097` (fix)
3. **Task 3: An accepted CodeQL entry names the exact place** - `fa7b324` (test), `6ff480f` (fix)

One more: `eb49ef0` (style), a long line wrapped in the test file.

## TDD Gate Compliance

Each test commit comes before its fix commit. Each red run was a real assertion failure, checked with `tdd-red-evidence`.

| Task | Red run | Target test | Why it failed | Verdict |
|---|---|---|---|---|
| 1 | 14 of 44 failed | two warnings of one rule on one path are two findings | the two warnings were one finding, with no warning number | `RED_EVIDENCE_OK` |
| 2 | 10 of 48 failed | a ZAP report that is not about our site ends with 2 | the report passed with 0 | `RED_EVIDENCE_OK` |
| 3 | 14 of 53 failed | an accepted CodeQL entry covers its rule at one file, line and column | an entry for another line still covered the result | `RED_EVIDENCE_OK` |

I read each target failure: it is the planned assertion, not a load or setup fault. The other failures of each run come from the new form of the entries, the new exit code rule or the new output line.

## Checks

- `node --test "tools/gates/findings.test.mjs"`: 53 pass, 0 fail, 0 skipped.
- `node --test "tools/gates/findings.test.mjs" "tools/gates/workflow-content.test.mjs"` after Task 3: 164 pass, 0 fail, 0 skipped.
- `grep -c "entry.count" tools/gates/findings.mjs`: 0.
- All tool tests as CI runs them, `"tools/**/*.test.mjs"`: 1094 pass, 0 fail, 0 skipped, nothing on the error stream.
- `node tools/gates/workflow-rules.mjs`: exit 0.
- The test "the list in the repo is empty" passes unchanged.

## Decisions Made

- Only a missing CodeQL column counts as column 1, as SARIF says. A null or a text blocks.
- Two older tests (no site named, a site without a name) still run with the codes 0, 1 and 2. For 1 and 2 they now expect the message about the exit code, which is checked first.

## Deviations from Plan

One small addition: the commit `eb49ef0` wraps one test line that was longer than 120 characters. No check changed.

## Known Stubs

None.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- **Until Plan 33 is in,** ZAP ends with 2 when it has warnings, so the check ends with 2. That is a stop, not a pass. It is planned. Nothing is pushed between the two plans.
- **Plan 26 has to read the new CodeQL line, apply D-177 and then remove the line.** D-177 is not decided here.
- **Plan 26 writes the three ZAP entries of D-204.** The `alert` value of each is the part after `zap-` in the result id in the Security tab.
- The ZAP results get new ids in the Security tab. GitHub should close the old ones after the next scan. Not seen yet.
- Nothing was pushed.

---
*Phase: 02-extra-gates*
*Completed: 2026-12-25*

## Self-Check: PASSED

The summary, the two changed files and the seven commits were found.

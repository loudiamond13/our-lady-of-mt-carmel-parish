---
phase: 02-extra-gates
plan: "14"
subsystem: infra
tags: [ci, zap, codeql, sarif, node]
status: complete
created: "2026-12-24T16:32:30-06:00"
updated: "2026-12-24T16:32:30-06:00"

requires:
  - phase: 02-extra-gates
    provides: "`rulingForm` takes rulings with three digits, and `parseJson` in `tools/gates/package-age.mjs` (plan 02-06)"
provides:
  - "`tools/gates/findings.mjs` decides for ZAP and CodeQL whether a run passes, and prints only a count"
  - "The option `--sarif` writes the blocking ZAP findings in the form of GitHub's Security tab"
  - "`tools/accepted-findings.json`, the one short list for both scanners, empty"
affects: [02-21, 02-25, 02-26, 02-28]

actuals:
  tokens: 8968
  tasks: 2
  commits: 4
commits: 4
plan_head_before: 3deff2b0e39e9f3f88bb0649d55be601f87362a1
plan_head_after: a8908d17f30e4ab9ac5fb49e5d924ecea401b492

tech-stack:
  added: []
  patterns:
    - "A gate that reads scanner reports prints fixed messages of its own. For any other error it prints only the kind"

key-files:
  created:
    - tools/gates/findings.mjs
    - tools/gates/findings.test.mjs
    - tools/accepted-findings.json
  modified: []

key-decisions:
  - "The `rule` of a ZAP entry is the plain rule number. The Security tab shows the same number with `zap-` before it"
  - "A report that could hide a finding ends with 2: a CodeQL file with an empty list of runs, or a ZAP alert without a number, a name or a usable address"

patterns-established:
  - "An accepted finding is left out of the SARIF file, so it makes no alert on GitHub"

requirements-completed: []

coverage:
  - id: D1
    description: "One finding that is not accepted blocks, for ZAP and for CodeQL, and each exit code of ZAP is judged"
    requirement: "CI-09"
    verification:
      - kind: unit
        ref: "node --test tools/gates/findings.test.mjs"
        status: pass
    human_judgment: false
  - id: D2
    description: "The output and the error text hold no rule name, address, path, file name or message"
    requirement: "CI-10"
    verification:
      - kind: unit
        ref: "tools/gates/findings.test.mjs#no detail of a ZAP finding is printed, for each exit code"
        status: pass
      - kind: unit
        ref: "tools/gates/findings.test.mjs#no detail of a CodeQL finding is printed, for each exit code"
        status: pass
    human_judgment: false
  - id: D3
    description: "The SARIF file holds only the rule number, the name, the paths and one fixed place"
    requirement: "CI-10"
    verification:
      - kind: unit
        ref: "tools/gates/findings.test.mjs#the SARIF file holds no request, answer, site, cookie or evidence"
        status: pass
    human_judgment: false
  - id: D4
    description: "GitHub takes the file, shows the details only in the Security tab, and makes no public note"
    requirement: "CI-10"
    verification: []
    human_judgment: true
    rationale: "Nothing is uploaded yet. Plan 02-28 looks at this on GitHub with a made-up finding"
---

# Phase 2 Plan 14: One decision for ZAP and CodeQL Summary

**One script blocks on every ZAP or CodeQL finding that is not on the short list, prints only the number, and writes the ZAP details as SARIF**

## Performance

- **Duration:** 8 min
- **Started:** 2026-12-24T16:24:17-06:00
- **Completed:** 2026-12-24T16:31:57-06:00
- **Tasks:** 2
- **Files:** 3 created

## Accomplishments

- `findings.mjs zap <report> <exit code>` and `findings.mjs codeql <folder>` end with 0, 1 or 2.
- The log holds one line with the count. Planted words are not in the output or the error text.
- With `--sarif <file>`, the blocking ZAP findings are written, one result for each rule, at line 1 of `LICENSE`.
- The accepted list is empty.

## Task Commits

| Task | RED | GREEN |
|------|-----|-------|
| 1: Count the findings that block | `45fc108` (test) | `e31c6a3` (feat) |
| 2: ZAP results for the Security tab | `3a2b365` (test) | `a8908d1` (feat) |

## The form of an accepted entry

| Key | ZAP | CodeQL |
|-----|-----|--------|
| `tool` | `zap` | `codeql` |
| `rule` | the number, without `zap-` | the rule id of CodeQL |
| `where` | the exact path, or a folder path that ends in `/*` | the file, as the report writes it |
| `count` | not allowed | a whole number from 1 |
| `reason`, `ruling` | filled, the ruling as `D-12` or `D-133` | the same |

A ZAP entry with `where` set to `/*` covers its rule on the whole site.

## TDD Gate Compliance

| Task | RED | Evidence check | GREEN |
|------|-----|----------------|-------|
| 1 | 25 tests, 25 failed | `RED_EVIDENCE_OK` | 25 of 25 passed |
| 2 | 35 tests, 10 failed | `RED_EVIDENCE_OK` | 35 of 35 passed |

- The first RED commit holds an empty module, so the tests fail on their assertions and not on the import. One of the 25 failed because the list file did not exist yet.
- In the first RED run of task 2, "a run that ends with 2 writes no SARIF file" passed, because every call with `--sarif` ended with 2. It now also checks that the error is not the usage text, and failed before the commit.
- "the fixed place is a file of the repo" passed before the code, as it should. It checks a fact of the repo.

## Checks

| Command | Result |
|---------|--------|
| `node --test tools/gates/findings.test.mjs` | exit 0, 35 pass, 0 fail, 0 skipped |
| `node --test "tools/**/*.test.mjs"` | exit 0, 650 pass, 0 fail, 0 skipped, no warning |
| `node tools/gates/private-details.mjs --history` | exit 0 |
| `node tools/gates/workflow-rules.mjs` | exit 0 |
| `node tools/gates/licenses.mjs` | exit 0 |

The commit hook and its secret scans passed on each commit. No workflow changed and nothing was uploaded.

## Not proven yet

- No real ZAP report and no real CodeQL report was read. The samples are made up. Plans 02-21 and 02-25 give the first real ones.
- GitHub has not seen the SARIF file. That it makes no public note (research A1) is tested in plan 02-28.
- `LICENSE` is not on `main` yet, in the local copy of `origin/main`. The fixed place needs it there. The early merge brings it (D-140).
- The tests on the Linux runner. They ran here with Node 24.21.0.

## Deviations from Plan

### Auto-fixed issues

**1. [Rule 1 - Bug] A test of task 1 asked for the usage text of task 2**
- **Found during:** Task 1
- **Issue:** The committed RED test expected `--sarif` in the usage text before the option existed
- **Fix:** The feat commit of task 1 takes it out of the test. The test commit of task 2 puts it back
- **Files modified:** `tools/gates/findings.test.mjs`
- **Committed in:** `e31c6a3`

**Total deviations:** 1 auto-fixed (1 bug in a test).
**Impact on plan:** none.

## Proposals, not built

Each is stricter than the plan asks.

1. End with 2 when a ZAP report names no site at all. Today exit code 0 with an empty list of sites passes.
2. End with 2 when a CodeQL report says that its own run did not succeed.
3. Refuse a ZAP entry whose `rule` is not a number or whose `where` does not start with `/`. Today such an entry covers nothing, so the finding still blocks.

## Issues Encountered

None.

## User Setup Required

None.

## Next Phase Readiness

- Plan 02-15 is next.
- Plan 02-21 calls the ZAP form. Until plan 02-25 adds the upload, the line "Details are in the Security tab." is not yet true for ZAP.

---
*Phase: 02-extra-gates*
*Completed: 2026-12-24*

## Self-Check: PASSED

The three files are on disk, and the four commits are in the branch.

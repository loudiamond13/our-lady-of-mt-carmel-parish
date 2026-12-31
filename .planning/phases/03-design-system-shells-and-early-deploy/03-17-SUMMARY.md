---
phase: 03-design-system-shells-and-early-deploy
plan: "17"
subsystem: infra
tags: [deploy, github-actions, workflow-dispatch, production-environment, secret-scan, betterleaks]

requires:
  - phase: 03-design-system-shells-and-early-deploy
    provides: "Plan 04: download-package.mjs. Plan 05: the environment production. Plan 14: deploy.mjs. Plan 15: the keep rules"
provides:
  - "deploy.yml with the inputs action, sha and database_script, started by hand only"
  - "Secret names HOST_SERVER, HOST_SITE, HOST_USER, HOST_PASSWORD, SITE_ADDRESS"
  - "package-content.mjs and download-package.mjs take the word betterleaks to scan with it alone (D-325)"
  - "Content test rules for stored secrets, the environment, commands and the choice of scanners"
affects: [03-32 first deploy, 03-33, 03-35 early GitHub checks]

estimate:
  tokens: 40000
actuals:
  tokens: 7410
  tasks: 2
  commits: 4
commits: 4
plan_head_before: ba77ca4189dedbdb1a17e4b8898ead1380f59036
plan_head_after: d1bbeeadd1a644826b1cd8ac980ed07467305a79

tech-stack:
  added: []
  patterns:
    - "A stored secret is allowed by exact line only, in the one step that needs it"
    - "A weaker check is chosen by name on the command line, never by leaving something out"

key-files:
  created:
    - .github/workflows/deploy.yml
  modified:
    - tools/gates/workflow-content.test.mjs
    - tools/gates/package-content.mjs
    - tools/gates/package-content.test.mjs
    - tools/deploy/download-package.mjs
    - tools/deploy/download-package.test.mjs

key-decisions:
  - "betterleaks alone is asked for as a second argument, so the choice shows in the command and the content test holds it"
  - "The step with the login runs in PowerShell, because Git Bash can rewrite a value that starts with a slash"
  - "The deploy job has a time limit of 45 minutes and the check job 15"

requirements-completed: []

coverage:
  - id: D1
    description: "A deploy workflow that only a start by hand runs, with one job that holds the login"
    requirement: DEP-01
    verification:
      - kind: unit
        ref: "node --test tools/gates/workflow-content.test.mjs (167 of 167)"
        status: pass
      - kind: other
        ref: "node tools/gates/workflow-rules.mjs (exit 0)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Both scanners check the package unless betterleaks is named, and another choice stops with 2"
    requirement: DEP-02
    verification:
      - kind: unit
        ref: "node --test tools/gates/package-content.test.mjs (154 of 154)"
        status: pass
      - kind: integration
        ref: "node --test tools/deploy/download-package.test.mjs (17 of 17)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The workflow runs on GitHub as written, with the real environment and host"
    requirement: DEP-05
    verification: []
    human_judgment: true
    rationale: "The workflow was never started. GitHub shows the Run button only after the owner's merge in Plan 32"

duration: 12min
completed: 2026-12-29
status: complete
created: "2026-12-29T10:59:18-06:00"
updated: "2026-12-29T10:59:18-06:00"
---

# Phase 3 Plan 17: The deploy button Summary

**A deploy workflow with four actions that only a start by hand can run, with the host login in one step of one job, and checks that refuse any looser copy of it. It has not been started.**

## Performance

- **Duration:** about 12 min
- **Started:** 2026-12-29T16:50:02Z
- **Completed:** 2026-12-29T16:59:18Z
- **Tasks:** 2
- **Files:** 1 new, 5 changed

## Accomplishments

- `deploy.yml` offers `dry-run` (first), `deploy`, `offline` and `online`, a commit id, and the tick box "I ran the database script of this version".
- `check` runs for `deploy` only. It has no login and no environment, and scans the package with both scanners.
- `deploy` runs on Windows in the environment `production`. It fetches and checks the package again, with betterleaks only (D-325). Nothing is handed over between the jobs.
- Both jobs run on `main` only, with `contents: read` and `actions: read`. One run at a time, never cancelled.
- No new package, action or tool. No new exception in any check.

## The workflow

| Job | Runs for | Login | Steps |
|---|---|---|---|
| `check` (Linux, 15 min) | `deploy` | none | both scanners, then download and check |
| `deploy` (Windows, 45 min) | all four actions | one step | for `deploy`: betterleaks, download and check. Then `deploy.mjs` |

## What the checks now refuse

`tools/gates/workflow-content.test.mjs` holds the file line by line. It also has four rules of their own, so a mistake is caught even when the list is changed with it:

- A stored secret anywhere but the five names, each once, in the step that runs `deploy.mjs`. Every other workflow still may not name `secrets` at all.
- An environment in any job but `deploy`.
- A command of the deploy that holds a `${{ }}` value, or runs over several lines.
- One scanner alone, anywhere but the `deploy` job. This covers `ci.yml` and the `check` job.

## Task Commits

1. **Task 1: the checks come first** - `a695372` (test)
2. **Task 2: the workflow** - `103558b` (test), `73c5a49` (feat), `d1bbeea` (ci)

## TDD Record

| Named test | Seen before the change | Evidence check |
|---|---|---|
| `DEP-01: the deploy workflow is there, and only a press of Run starts it` | `the deploy workflow is missing` | `RED_EVIDENCE_OK` |
| `D-325: betterleaks alone checks the package when it is asked for by name` | exit status 2, expected 0 | `RED_EVIDENCE_OK` |
| `D-325: betterleaks alone checks the downloaded package when it is asked for by name` | exit status 2, expected 0 | `RED_EVIDENCE_OK` |

Semantic assessment: each named test ran and failed on its own assertion, for the planned reason.

The whole content test before the workflow was written: 167 tests, 129 passed, 38 failed. All failures needed `deploy.yml`, and the list test was one of them.

The tests that a wrong or empty choice ends with 2 passed from the start. The old code refused every second argument. They guard a rule that already held.

## Checks run, with their results

All on the owner's PC, with Node 24.21.0.

| Check | Result |
|---|---|
| All script tests with the no-skips reporter, as CI runs them, before any change | 1611 passed, 0 failed, 0 skipped |
| The same after the last code change | 1665 passed, 0 failed, 0 skipped, exit 0 |
| `node --test tools/gates/workflow-rules.test.mjs` | 63 passed, 0 failed |
| `node --test tools/gates/workflow-content.test.mjs` | 167 passed, 0 failed |
| `node tools/gates/workflow-rules.mjs` | exit 0 |
| `scan-text.mjs`, gitleaks and betterleaks, on the four commits | no secrets found |
| Commit titles and hidden files checks on the four commits | passed |
| `npm run format:check` in the client | clean |
| Prettier on `download-package.mjs` | clean |

The busy check before the full test run showed nothing running.

## Decisions Made

See `key-decisions` above. None changes a ruling.

## Deviations from Plan

**1. `workflow-rules.mjs` and its test are unchanged.** It already reads the `environment` line and the input types, so nothing had to be added. The new rules sit in the content test, where the old rule about stored secrets was.

**2. [Rule 2 - Missing critical] Rules beyond the planted mistakes.** The environment, command and scanner rules above were added so that one edit of the list cannot remove them.

**3. Small choices the plan did not name.** `default: dry-run` is written out. The time limit is 45 minutes, above the 30 asked for. The D-325 tests and code were made in Task 2.

**Total deviations:** 1 added check set, no scope change.

## Issues Encountered

The orchestrator committed rulings D-326 to D-330 while this plan ran. They do not touch it. The commit count starts after that commit.

## Not proven and not run

- **The workflow itself.** It was not started. Nothing was pushed, and no host was contacted.
- **`actionlint` and `zizmor`.** The project installs them for Linux only, so they were not run here. They run on the pull request. If one asks for an exception, stop and ask the owner.
- **The Windows steps on GitHub.** `get-tools.sh` has never installed betterleaks on a build machine of GitHub, and Web Deploy there is not confirmed. A `dry-run` does not try the install or the package check.
- Lint rule checks, client, server and browser tests: no client or server code changed.
- Prettier on four other changed test and gate files: they were not clean before this plan, and CI does not format-check `tools`.

## Open for the owner

**1. A session on the owner's PC could start a deploy by command.** GitHub cannot tell a press of Run from `gh workflow run` or the API with the owner's sign-in. This includes `offline`, which takes the site down.
- **A (recommended):** make the owner's personal Claude settings ask before `gh workflow run`, as D-229 did for merges. It would not catch the raw API.
- **B:** accept the risk, as D-238 did for merges.
- **C:** add a required reviewer to `production`, so each run waits for one more click. This changes D-303.

**2. The Windows install is first tried by the first real deploy.** If it fails, the run stops before the host is touched, but the repair needs a new pull request with both reviews (D-320).
- **A (recommended):** add a step to the Windows job of CI that installs betterleaks the same way, so it is proven before the merge. One line in `ci.yml` and its list entry. The scanner rule then allows that one line.
- **B:** keep it as built.

**3. The Run window shows the raw names `action` and `sha`.** Only the tick box has words (D-302).
- **A (recommended):** label them "What to do" and "Full commit id of main (for deploy only)".
- **B:** keep the names.

Still open from earlier plans and needed before Plan 32: going back to an older package (B-40), the site name on the command line (B-45), and the first deploy stopping at the wait (B-54).

## Known Stubs

None.

## Requirements

DEP-01, DEP-02, DEP-05, DEP-07 and DEP-08 stay open. `requirements.ready-ids` blocks all five, because later plans share them.

## User Setup Required

None in this plan. In Plan 32 the owner creates the environment first, types the five secrets, and only then presses Run.

## Next Phase Readiness

The workflow is ready for the reviews and the owner's merge in Plan 32. Plan 35 can push early, so `actionlint` and `zizmor` read the new file (D-318).

---
*Phase: 03-design-system-shells-and-early-deploy*
*Completed: 2026-12-29*

## Self-Check: PASSED

The new file, the five changed files and the four commits were found. The commit count of 4 was measured with `git rev-list --count`.

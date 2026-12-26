---
phase: 02-extra-gates
plan: "33"
subsystem: testing
tags: [zap, automation-plan, github-actions, workflow-rules, node-test]
created: "2026-12-25T20:30:48-06:00"
updated: "2026-12-25T20:30:48-06:00"

requires:
  - phase: 02-extra-gates
    provides: "The findings gate that reads ZAP's JSON report and ZAP's exit code (02-32)"
provides:
  - "`tools/zap-plan.yaml`: the scan plan of ZAP, with no limit per rule, pinned by a test"
  - "`zap.yml` copies the plan and starts ZAP with it, with the second limit off"
  - "The workflow rule allows one exact command behind the scan image"
affects: ["02-26"]

actuals:
  tokens: 3408
  tasks: 2
  commits: 4

commits: 4
plan_head_before: c0a582c81c3f89b0a3cb9e80e81808e570c03883
plan_head_after: 96055a0690d6ce8b70adaa44500ebea69096ea5a

tech-stack:
  added: []
  patterns:
    - "A command in an approved image is compared word for word with one list"

key-files:
  created:
    - tools/zap-plan.yaml
    - tools/gates/zap-plan.test.mjs
  modified:
    - .github/workflows/zap.yml
    - tools/gates/workflow-rules.mjs
    - tools/gates/workflow-rules.test.mjs
    - tools/gates/workflow-content.test.mjs

key-decisions:
  - "The plan leaves out `excludePaths`, so nothing is excluded"
  - "Each ZAP exit code but 0 is red. findings.mjs alone judges the findings"

requirements-completed: []

coverage:
  - id: D1
    description: "What ZAP scans and reports stands in one tracked plan, with no limit per rule (D-205)"
    requirement: "CI-10"
    verification:
      - kind: unit
        ref: "node --test tools/gates/zap-plan.test.mjs"
        status: pass
    human_judgment: false
  - id: D2
    description: "The workflow copies the plan and starts ZAP with it, and the rule allows this one command only (D-135, D-205)"
    requirement: "CI-10"
    verification:
      - kind: unit
        ref: "node --test tools/gates/workflow-rules.test.mjs tools/gates/workflow-content.test.mjs"
        status: pass
      - kind: other
        ref: "node tools/gates/workflow-rules.mjs"
        status: pass
    human_judgment: false
  - id: D3
    description: "The pinned ZAP runs this plan on GitHub, ends with 0 and writes a report with every example"
    requirement: "CI-10"
    verification: []
    human_judgment: true
    rationale: "No Docker and no ZAP run on this PC. Plan 26 has the first real run"

duration: 6min
completed: 2026-12-25
status: complete
---

# Phase 2 Plan 33: ZAP gets its own scan plan Summary

**ZAP now runs a pinned scan plan with both of its limits off, and only this one exact command may start in the scan image**

## Performance

- **Duration:** about 6 min after the reading
- **Started:** 2026-12-26T02:25:49Z
- **Completed:** 2026-12-26T02:30:48Z
- **Tasks:** 2
- **Files modified:** 6

## Accomplishments

- `tools/zap-plan.yaml` does what the baseline scan did: one minute of walking through the site, a wait for all passive rules, the same JSON report. It has no summary job, no exit code job, no filter and no rule number.
- The limit per rule is off in the plan (`maxAlertsPerRule: 0`). The limit for warnings that are everywhere is off in the start command (`-config alert.systemicLimit=0`).
- The rule in `workflow-rules.mjs` is stricter than before. The options of the script were free. Now each word behind the image is fixed.
- The image, its digest, the shared folder, the rights of the job, its time limit, `--log`, `-silent` and the `findings.mjs` line are unchanged.

## The exit codes of ZAP

Only 0 can pass. `findings.mjs` ends with 2 for each other code and prints the number.

| Code | Meaning | Check |
|---|---|---|
| 0 | The plan ran with no error and no warning | The report decides. A missing report is red |
| 1 | An error, such as a plan file that cannot be read or a job that fails | Red |
| 2 | ZAP warns about the plan | Red. The plan file is then mended |
| other | Docker or the app did not run as expected | Red |

**The first real run is on GitHub, in Plan 26.** Nothing here ran Docker or ZAP.

## The scan plan against ZAP's source

"Copies" are the files read before for this phase. "Add-on source" is public source that I read for this plan: pscan 0.6.0, spider 0.20.0, reports 0.39.0 to 0.46.0, automation 0.62.0. The image was not opened, so its exact add-on versions are not known.

| Value | Confirmed in |
|---|---|
| `env.contexts` with `name`, `urls` | Copies: `common.py` (`get_af_env`), `environment.html` |
| `env.parameters.failOnError`, `progressToStdout` | Copies: `common.py`. Add-on source: `AutomationEnvironment.java` |
| job `passiveScan-config`, `maxAlertsPerRule`, `enableTags` | Copies: `PassiveScanConfigJob.java` |
| `maxAlertsPerRule: 0` means no limit | Copies: `PassiveScanTaskHelper.java` (the limit holds only above 0) |
| job `spider`, `url`, `maxDuration` in minutes | Copies: `common.py`, `baseline.py` (1 minute). Add-on source: `SpiderJob.java` |
| job `passiveScan-wait`, `maxDuration: 0` waits until all is done | Add-on source: `PassiveScanWaitJob.java`. Copies: `baseline.py` (0 by default) |
| job `report`, `template`, `reportDir`, `reportFile`, `reportTitle`, `reportDescription` | Copies: `common.py`. Add-on source: `ReportJob.java` |
| `traditional-json`, and `report.json` keeps its name | Copies: `template.yaml`, `report.json`. Add-on source: `ReportJob.java` |
| `-config alert.systemicLimit=0` means no limit | Copies: `AlertParam.java`, `ExtensionAlert.java` (`limit > 0`), `CommandLine.java` |
| `-cmd`, `-silent`, `-autorun` | Copies: `CommandLine.java`, `ExtensionAutomation.java` |
| exit codes 0, 1, 2 | Copies: `ExtensionAutomation.java` |
| `zap.sh` is found without a path | Copies: `Dockerfile-stable` (`/zap/` is on `PATH`) |

ZAP has a third setting, `alert.maxInstances` (20 by default), that the plan does not name. It does not cut our report: the JSON report lists all examples of a warning, in reports 0.39.0 to 0.46.0. Only the old XML output of ZAP uses it. So nothing was changed for it.

Not confirmed by any source here: the baseline script started ZAP through `zap-x.sh`, which also starts a virtual display. The new command calls `zap.sh`. The plan needs no browser, but only the run in Plan 26 proves it.

## Task Commits

1. **Task 1: The scan plan of ZAP** - `faf52a4` (test), `9bbcd7e` (ci)
2. **Task 2: The workflow starts ZAP with this plan** - `32acf48` (test), `96055a0` (ci)

## TDD Gate Compliance

Each test commit comes before its change. The change commits are titled `ci(02-33)`, as the plan says, and not `feat` or `fix`. A check that looks only for those two words will not see them.

| Red run | Target test | Why it failed | Verdict |
|---|---|---|---|
| 5 of 5 failed | the scan plan of ZAP holds these lines and no other | there was no plan file | `RED_EVIDENCE_OK` |
| 7 of 63 failed | only ZAP with our scan plan may start in the image | the rule still allowed the old script | `RED_EVIDENCE_OK` |
| 6 of 115 failed | every workflow holds exactly the settings and steps on its list | `zap.yml` had no copy step and the old command | `RED_EVIDENCE_OK` |

All failures were assertions, not load or setup faults.

## Checks

| Check | Result |
|---|---|
| `node --test "tools/gates/zap-plan.test.mjs"` | 5 pass, 0 fail, 0 skipped |
| `node --test` on the rule, content and plan tests | 183 pass, 0 fail, 0 skipped |
| `node --test "tools/**/*.test.mjs"` | 1135 pass, 0 fail, 0 skipped |
| `node tools/gates/workflow-rules.mjs` | exit 0, no finding, before and after each `ci` commit |
| `grep -c "zap-baseline" .github/workflows/zap.yml` | 0 |

Wrong plans, tried once each on the real file and then restored:

| Change | Result |
|---|---|
| `maxAlertsPerRule: 10` | exit 1, 2 of 5 fail |
| another port in the spider address | exit 1, 2 of 5 fail |
| one job more (`outputSummary`) | exit 1, 2 of 5 fail |
| one job less (`passiveScan-wait`) | exit 1, 2 of 5 fail |

## Files Created/Modified

- `tools/zap-plan.yaml` - what ZAP scans and where the report goes
- `tools/gates/zap-plan.test.mjs` - pins the lines of the plan
- `.github/workflows/zap.yml` - copy step, new start command, comments
- `tools/gates/workflow-rules.mjs` - the one allowed command in the scan image
- `tools/gates/workflow-rules.test.mjs` - tests for that command
- `tools/gates/workflow-content.test.mjs` - the new steps, and the changes it must catch

## Decisions Made

None beyond the plan, but for one small form: the plan file leaves out `excludePaths` instead of writing an empty list.

## Deviations from Plan

None - plan executed as written. In the content test, the case "warnings that are ignored" became two cases about the exit code of ZAP, because the old option no longer exists.

## Issues Encountered

None.

## Next Phase Readiness

Plan 26 runs the scan on GitHub for the first time. A red check with ZAP's exit code 2 means a warning about the plan file. `tools/accepted-findings.json` is still `[]`.

---
*Phase: 02-extra-gates*
*Completed: 2026-12-25*

## Self-Check: PASSED

All seven files exist, and the four task commits are in the branch.

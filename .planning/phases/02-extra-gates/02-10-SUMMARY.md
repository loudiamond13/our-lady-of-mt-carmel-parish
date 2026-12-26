---
phase: 02-extra-gates
plan: "10"
subsystem: testing
tags: [ci, gate, workflows, docker, images, zap, codeql]
status: complete
created: "2026-12-24T15:56:42-06:00"
updated: "2026-12-24T15:56:42-06:00"

requires: []
provides:
  - "`workflow-rules.mjs` lets an image run only by an approved digest, also in shell and custom shell text (D-135)"
  - "`actions/upload-artifact` v7.0.2 is allowed at its commit (D-134)"
  - "A job may call a workflow file of this folder, with stated permissions and no secrets (CI-11)"
  - "`codeql.yml` needs a `codeql result` job, held to the rules of `gate result`"
affects: [02-13, 02-19, 02-20, 02-21, 02-22, 02-24, 02-25]

actuals:
  tokens: 7934
  tasks: 2
  commits: 7
commits: 7
plan_head_before: 86f71508345e84f032518e3296a6181f4ea35ba7
plan_head_after: e4560b1c8fb5f1019c279e95fa17a43966a6a654

tech-stack:
  added: []
  patterns:
    - "Shell text that names docker is read as commands, and anything not known is refused"

key-files:
  created: []
  modified:
    - tools/gates/workflow-rules.mjs
    - tools/gates/workflow-rules.test.mjs

key-decisions:
  - "D-135: the database image is allowed only as a job or service image, and the ZAP image only with docker run. The owner has not ruled on this split"
  - "D-135: docker run takes only --rm, --network host and -v of a folder below RUNNER_TEMP to /zap/wrk, and every other docker command is refused. This is stricter than the plan, and the owner has not ruled on it"

patterns-established: []

requirements-completed: []

coverage:
  - id: D1
    description: "Only an approved image can run, as a service or with docker run in shell text"
    requirement: CI-10
    verification:
      - kind: unit
        ref: "tools/gates/workflow-rules.test.mjs"
        status: pass
    human_judgment: false
  - id: D2
    description: "The upload action passes at its approved commit and at no other"
    requirement: CI-03
    verification:
      - kind: unit
        ref: "tools/gates/workflow-rules.test.mjs#D-134: each approved action passes at its commit, with its version in a comment"
        status: pass
    human_judgment: false
  - id: D3
    description: "A call is allowed only to a workflow file of this folder, and codeql.yml needs its final job"
    requirement: CI-11
    verification:
      - kind: unit
        ref: "tools/gates/workflow-rules.test.mjs"
        status: pass
    human_judgment: false
---

# Phase 2 Plan 10: Wider workflow rules Summary

**The workflow gate now reads shell text for docker commands, allows images only by approved digest, and knows the upload action, local workflow calls and the second final job.**

## Performance

- **Duration:** about 8 min by the clock, after the reading
- **Started:** 2026-12-24T15:48:58-06:00
- **Completed:** 2026-12-24T15:56:42-06:00
- **Tasks:** 2
- **Files:** 2

## What the gate now asks

- **Images:** the two of D-135 and `ci.yml`, by name and full digest. The database image is for a job or service. The ZAP image is for `docker run`.
- **Shell text** (`run` and `shell`) that names docker: only `docker run`, only the options `--rm`, `--network host` and the scan folder mount, only `zap-baseline.py`, and no word that could change at run time.
- **Actions:** the four of D-53 and `actions/upload-artifact` of D-134. No CodeQL action.
- **Calls:** only a job, only a file of the workflow folder, with its `permissions`, and no `secrets`.
- **Final jobs:** `gate result` in `ci.yml`, `codeql result` in `codeql.yml`.
- **Triggers:** `workflow_run` is now refused too. The plan said it stays refused, but the gate did not refuse it before.

## Task commits

1. **Task 1, red:** `a91b7ef` test(02-10): expect only approved images in shell text
2. **Task 1, sample fix:** `0b639dc` test(02-10): put the quoted samples into block text
3. **Task 1, green:** `c7a05f3` ci(02-10): check images in shell text
4. **Task 2, red:** `6692aa4` test(02-10): expect local calls and the approved upload action
5. **Task 2, green:** `1bb064f` ci(02-10): allow local workflow calls and the approved upload
6. **Fix, red:** `393ef3a` test(02-10): expect a hash inside an expansion to hide nothing
7. **Fix, green:** `e4560b1` ci(02-10): refuse a hash inside an expansion beside docker

## Check results

| Check | Result |
|-------|--------|
| Task 1 red | 36 tests, 28 pass, 8 fail, `RED_EVIDENCE_OK` |
| Task 2 red | 44 tests, 37 pass, 7 fail, `RED_EVIDENCE_OK` |
| Fix red | 45 tests, 44 pass, 1 fail, `RED_EVIDENCE_OK` |
| `node --test "tools/gates/workflow-rules.test.mjs"` | 45 pass, 0 fail, 0 skipped |
| `node --test "tools/gates/workflow-rules.test.mjs" "tools/gates/workflow-content.test.mjs"` | 79 pass, 0 fail, 0 skipped |
| `node --test "tools/**/*.test.mjs"` | exit 0, 573 pass, 0 fail, 0 skipped, no warning |
| `node tools/gates/workflow-rules.mjs` | exit 0 on `ci.yml` and `hygiene.yml` |
| `node tools/gates/private-details.mjs --history` | exit 0 |

No workflow changed.

## TDD Gate Compliance

Each code commit follows its failing test commit. The code commits are titled `ci`, as the plan asks, not `feat` or `fix`. So a search for `feat(02-10)` finds nothing.

## Not proven yet

- The tests and the gate on the Linux runner in CI. They ran here with Node 24.21.0, and CI uses 24.24.0.
- A real `docker run` of the ZAP image, and a real local call. Plans 21 and 22 make the first ones. The samples follow the command in plan 21.

## Deviations from Plan

### Auto-fixed issues

**1. [Rule 1 - Bug] Two samples never reached the shell check**
- **Found during:** Task 1
- **Issue:** A one-line value that starts with a quote or a backtick is already refused as YAML.
- **Fix:** Both samples are now block text.
- **Commit:** `0b639dc`

**2. [Rule 1 - Bug] A hash could hide a docker command**
- **Found during:** Review after Task 2
- **Issue:** In `echo ${x:- #}; docker pull ...` bash does not start a comment at `#`, but the gate did, so it did not see the command.
- **Fix:** A `#` inside `${...}` beside docker is refused.
- **Commits:** `393ef3a`, `e4560b1`

### Changes to older tests

- The sample database image is now the approved one, and a job container with another digest is now refused (D-135).
- The refused upload sample is now `actions/cache`, as the plan says.

---

**Total deviations:** 2 auto-fixed. **Impact:** no scope change.

## Stricter than the plan

The owner has not ruled on these. Each one refuses more, none less.

- `docker run` has a short list of allowed parts, not a list of banned ones. So `--entrypoint`, `--env` and `--mount` are refused too.
- A mount must come from a folder below `$RUNNER_TEMP` and go to `/zap/wrk`.
- `docker exec`, `ps`, `logs` and all other docker commands are refused.
- The keys `run`, `shell` and `secrets` must be written in lower case.

## Limits

- The gate reads workflow text only. It does not see docker called from a script file, or a name built at run time.
- A `run` that names docker anywhere, such as in a file name, is read strictly.
- A backslash at a line end in a folded (`>`) block is refused where bash would get an escaped space.

## Proposals, not built

- Refuse the `--hook` option of `zap-baseline.py`. It runs a script inside the container. The content test of plan 21 will pin the whole command.
- Read `podman` and `nerdctl` commands like docker ones. Today they pass without any check.
- Check `options`, `ports` and `volumes` of job containers and services. Today `--privileged` in `options` passes.

## Next

Ready for 02-11. Plan 02-03 is still open and waits for the owner. CI-03, CI-10 and CI-11 are not marked done, because later plans cover them too.

## Self-Check: PASSED

The seven commits are on this branch, and both files are on disk.

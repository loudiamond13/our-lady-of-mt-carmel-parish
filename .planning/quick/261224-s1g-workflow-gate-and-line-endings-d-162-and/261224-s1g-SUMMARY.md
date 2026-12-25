---
phase: quick-261224-s1g
plan: "01"
subsystem: infra
tags: [github-actions, workflow-gate, podman, nerdctl, editorconfig, ci]
created: "2026-12-24T20:30:43-06:00"
updated: "2026-12-24T20:30:43-06:00"

requires:
  - phase: 02-extra-gates
    provides: the workflow gate, its content test and the hygiene workflow
provides:
  - podman and nerdctl are held to the docker rules
  - a job container or service may set only health checks and bare container ports, and no volume
  - LF for C# files, with the migrations left alone
  - a docs run also runs the merge rules test
affects: [02-extra-gates, later workflow changes]

actuals:
  tokens: 3967
  tasks: 3
  commits: 7
commits: 7
plan_head_before: 0999c59773a8814adbed41fa96589d0a1a00d4f3
plan_head_after: 69fefe692b6213c50aec89635be9ecbaddf3a13f

tech-stack:
  added: []
  patterns:
    - "Container settings are a short list of what is allowed, read in any letter case"

key-files:
  created:
    - .editorconfig
  modified:
    - tools/gates/workflow-rules.mjs
    - tools/gates/workflow-rules.test.mjs
    - tools/gates/workflow-content.test.mjs
    - .github/workflows/hygiene.yml

key-decisions:
  - "The options of a container are also read as GitHub's runner splits them, so a line break cannot free a word for the image's place (bug fix needed for the plan's must-have)"
  - "A quoted option value may not start with a dash either"

requirements-completed: [CI-02, CI-05, CI-10, GATE-03]

coverage:
  - id: D1
    description: "A podman or nerdctl command in a workflow is held to the docker rules"
    requirement: "CI-10"
    verification:
      - kind: unit
        ref: "tools/gates/workflow-rules.test.mjs#D-162: podman and nerdctl are held to the docker rules"
        status: pass
    human_judgment: false
  - id: D2
    description: "A container may have only the five health check options, bare container ports and no volume"
    requirement: "CI-10"
    verification:
      - kind: unit
        ref: "tools/gates/workflow-rules.test.mjs#D-162: every other option of a container is refused"
        status: pass
      - kind: unit
        ref: "tools/gates/workflow-rules.test.mjs#D-162: a line break does not split words for the runner, so it cannot free a value"
        status: pass
      - kind: other
        ref: "node tools/gates/workflow-rules.mjs"
        status: pass
    human_judgment: false
  - id: D3
    description: "The format check of both C# projects passes on this PC, and no C# file changed"
    requirement: "CI-02"
    verification:
      - kind: other
        ref: "dotnet format <both projects> --verify-no-changes --no-restore"
        status: pass
    human_judgment: false
  - id: D4
    description: "A docs run also checks the pull request template against the merge rules"
    requirement: "CI-05"
    verification:
      - kind: unit
        ref: "tools/gates/workflow-content.test.mjs#hygiene.yml with no merge rules test is refused"
        status: pass
    human_judgment: true
    rationale: "Nothing is pushed, so the changed step has not run on GitHub, and actionlint and zizmor have not read it"

duration: 10min
completed: 2026-12-24
status: complete
---

# Quick 261224-s1g Plan 01: Workflow gate and line endings (D-162 and D-168) Summary

**The workflow gate now reads podman and nerdctl like docker and allows containers only health checks and bare ports, C# files use LF, and a docs run also runs the merge rules test.**

## Performance

- **Duration:** about 10 minutes
- **Started:** 2026-12-24T20:21:10-06:00
- **Completed:** 2026-12-24T20:30:43-06:00
- **Tasks:** 3 of 3
- **Files changed:** 5

## Accomplishments

- One short list names `docker`, `podman` and `nerdctl`. The same allowed parts apply to all three.
- A job container or service may set only the five health check options, only bare container ports and no volume. All four workflows pass unchanged.
- `.editorconfig` holds the exact text of D-168. Both format checks now end with 0 on this PC.
- The template step of `hygiene.yml` also runs `tools/merge/merge-rules.test.mjs`.

## Task Commits

1. `632642c` test(261224-s1g): expect podman and nerdctl to be read like docker
2. `d3a057c` feat(261224-s1g): read podman and nerdctl like docker
3. `94ad0fa` test(261224-s1g): expect only health checks and bare ports on containers
4. `942cf70` feat(261224-s1g): allow only health checks and bare ports on containers
5. `4973d0d` build(261224-s1g): use LF for C# files
6. `56ccaf7` test(261224-s1g): expect the merge rules test in hygiene
7. `69fefe6` ci(261224-s1g): run the merge rules test in hygiene

Nothing is pushed. This summary and the plan are not committed, as the plan says.

## Test first

Each red report was accepted by `gsd_run check tdd-red-evidence` (`RED_EVIDENCE_OK`). Each failing test failed on its own assertion.

| Step | Red result | Green result |
|------|-----------|--------------|
| podman and nerdctl | 48 tests, 46 pass, 2 fail | gate and content tests: 121 pass, 0 fail |
| container settings | 58 tests, 51 pass, 7 fail | gate and content tests: 131 pass, 0 fail |
| template step | 74 tests, 72 pass, 2 fail | gate and content tests: 132 pass, 0 fail |

No older test changed, apart from the one expected step of `hygiene.yml`.

The format check was the failing check of Task 2. Before the change the test project ended with 0 and the server project with 2, naming only `OLMCP.Server\Shared\Logging\SafeSink.cs` (48,27) and (49,74).

## Final checks

| Check | Result |
|-------|--------|
| All script tests with `no-skips.mjs` | exit 0: 886 tests, 886 pass, 0 fail, 0 skipped |
| `node tools/gates/workflow-rules.mjs` | exit 0 |
| `node tools/gates/licenses.mjs` | exit 0: 182 npm packages, 0 failed |
| `dotnet format` of both projects, `--verify-no-changes` | exit 0 and 0 |
| Full rebuild in Release | exit 0: 0 warnings, 0 errors |
| `npm --prefix olmcp.client run format:check` | exit 0 |
| `git diff --name-only 0999c59 HEAD` | the five files of this plan |
| `git status --short` | only `.planning/state.json` and the folder of this task |

## Deviations from Plan

**1. [Rule 1 - Bug] A line break in `options` could have let another image run**

- **Found during:** Task 1, round two, before writing the rule.
- **Issue:** GitHub's runner splits `options` at spaces and tabs only, not at line breaks. It puts the text just before the image in `docker create`. A rule that only matches the whole text would pass a `|` block with `--health-cmd x` and then `--health-retries alpine`. The runner reads `x`, the line break and `--health-retries` as one word, so `alpine` becomes the image. That breaks D-135 and the must-have of this plan.
- **How it was checked:** by reading the public source (`DockerCommandManager.cs` and `ContainerInfo.cs` of `actions/runner`, main branch, and the argument splitting of `Process.Unix.cs` of .NET 8.0.0). Not run on GitHub.
- **Fix:** after the whole match, the text is read a second time as the runner splits it. A word in the image's place is allowed only when it holds a line break itself, because docker then starts nothing. The `|` block of `ci.yml`'s five options still passes, as the plan asks. Only spaces, tabs and line breaks count as separators, so a no-break space does not.
- **Files:** `tools/gates/workflow-rules.mjs`, `tools/gates/workflow-rules.test.mjs`
- **Commit:** `942cf70`

**2. [Rule 1 - Bug] One wrong test case of mine**

- The red commit `94ad0fa` held one folded-block case that was not a real problem: the spaces of the deeper line do split the words. `942cf70` changes it to a case that is one. The rule did not change for this.

**Small reading of the plan:** "Each finding names the job, the line and `D-162`" is applied to the container settings. Findings on podman and nerdctl commands come from the docker rules, which stay as they are: they name the line and `D-135`.

## Open question for the owner (not decided, copied from the plan)

**A service can also have the keys `entrypoint` and `command`.** GitHub's guide lists both. They start another program inside the approved image. D-162 names only `options`, `ports` and `volumes`, so the gate will still let them pass. No workflow uses them today, and the content test would show such a change.

Options:
- **A (recommended):** refuse both keys. `docker run` already refuses `--entrypoint`, so the two rules would match.
- **B:** leave it to the content test.

**New since planning, and it makes A more important.** The runner's source puts `entrypoint` in double quotes without escaping it. So a double quote inside `entrypoint` can add any option before the image, such as `--privileged`, or another image. The gate does not stop this today. The content test would still show the change.

## Proposal, not built

**Refuse every line break inside `options`.** It is shorter and easier to review than the second reading above. It would also refuse the `|` block that this plan lists as passing. By the runner's source, such a block cannot start a container on GitHub anyway.

- **A (recommended):** refuse line breaks, because a rule you can read in one line is safer.
- **B:** keep it as built.

## Limits

- The gate knows three programs: docker, podman and nerdctl. Another one, such as buildah, is not seen.
- It checks how the health command is written, not what it does. That command runs inside the container only.
- The migrations now count as generated code, as D-168 says, so some code checks skip them.
- `actionlint` and `zizmor` are not on this PC. They read the changed `hygiene.yml` on GitHub.
- Some messages say "docker" also when the command is podman or nerdctl. Only the message about `run` names the program found.
- How the runner reads `options` comes from its source on 2026-12-24. A later runner could differ.

## Issues Encountered

None open. No flaky test was seen.

## User Setup Required

None.

## Next Phase Readiness

Choices 31 to 35 and the question above stay with the owner. `STATE.md`, `ROADMAP.md`, `REQUIREMENTS.md` and `.planning/WINDOWS.md` were not changed.

## Self-Check: PASSED

The summary and `.editorconfig` exist, and all seven commits are in `HEAD`.

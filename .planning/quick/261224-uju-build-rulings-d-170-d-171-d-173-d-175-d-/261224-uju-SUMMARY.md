---
phase: quick-261224-uju
plan: "01"
subsystem: infra
tags: [ci-gates, workflow-rules, notices, node-test, zap]
created: "2026-12-24T22:47:50-06:00"
updated: "2026-12-24T22:47:50-06:00"
requires:
  - phase: 02-extra-gates
    provides: the gates, scripts and workflows that these rulings tighten
provides:
  - No other entrypoint, command or line break on job containers and services (D-175, D-176)
  - The package is uploaded only by a push to main (D-171)
  - with-app ends with 70 when the app ended before the command did (D-173)
  - A ZAP report with a nameless site ends with 2 (D-179)
  - The merge check finds an open box behind a lone carriage return (D-180)
  - A script test file that did not come to its end fails the run and is named (D-181)
  - The notices name Rolldown and es-module-shims (D-170)
affects: [02-24, 02-25, 02-27]
tech-stack:
  added: []
  patterns:
    - A version pin test stops an update until a copied piece of code was read again
key-files:
  created:
    - tools/gates/license-texts/es-module-shims.txt
  modified:
    - tools/gates/workflow-rules.mjs
    - .github/workflows/ci.yml
    - tools/with-app.mjs
    - tools/gates/findings.mjs
    - tools/merge/merge-rules.mjs
    - tools/gates/no-skips.mjs
    - tools/gates/notices.mjs
key-decisions:
  - None new. The plan built rulings D-170, D-171, D-173, D-175, D-176, D-179, D-180 and D-181.
requirements-completed: [CI-02, CI-03, CI-10, GATE-03]
actuals:
  tokens: 10800
  tasks: 7
  commits: 14
commits: 14
plan_head_before: 10e5d378726b2cbe122e781185a592ad4ba0520a
plan_head_after: b68844015e724f451b38a7e0fb69e36fdc4d8491
coverage:
  - id: D1
    description: The workflow gate refuses entrypoint, command and every line break in options on containers
    verification:
      - kind: unit
        ref: tools/gates/workflow-rules.test.mjs
        status: pass
    human_judgment: false
  - id: D2
    description: The upload and digest steps carry the push and main condition
    verification:
      - kind: unit
        ref: tools/gates/workflow-content.test.mjs
        status: pass
    human_judgment: true
    rationale: Only the workflow text is proven. The condition on GitHub is first seen in plan 02-27.
  - id: D3
    description: with-app ends with 70 when the app ended first
    verification:
      - kind: unit
        ref: tools/with-app.test.mjs
        status: pass
    human_judgment: false
  - id: D4
    description: A ZAP report with a site without a name ends with 2
    verification:
      - kind: unit
        ref: tools/gates/findings.test.mjs
        status: pass
    human_judgment: false
  - id: D5
    description: An open box behind a lone carriage return stops the merge
    verification:
      - kind: unit
        ref: tools/merge/merge-rules.test.mjs
        status: pass
    human_judgment: false
  - id: D6
    description: A script test file that did not come to its end is named
    verification:
      - kind: unit
        ref: tools/gates/no-skips.test.mjs
        status: pass
    human_judgment: false
  - id: D7
    description: The notices name Rolldown and es-module-shims, and a new Rolldown version stops the tests
    verification:
      - kind: unit
        ref: tools/gates/notices.test.mjs
        status: pass
      - kind: integration
        ref: "node tools/gates/notices.mjs on a local build: 46 packages, 0 findings"
        status: pass
    human_judgment: false
duration: 12min
completed: 2026-12-24
status: complete
---

# Quick task 261224-uju: build rulings D-170 to D-181 Summary

**Eight owner rulings are built as tighter gates and two more license notices, in 14 commits, none pushed.**

## Performance

- **Duration:** about 12 min
- **Started:** 2026-12-24T22:35:54-06:00
- **Completed:** 2026-12-24T22:47:50-06:00
- **Tasks:** 7 of 7
- **Files:** 15 (1 new), 341 lines added, 75 removed

## Task Commits

Each task has a test commit first, then the code commit.

| Task | Rulings | Test commit | Red before | Code commit | Green after |
|---|---|---|---|---|---|
| 1 | D-175, D-176 | `ea55131` | 4 of 60 failed | `854d540` | 60 of 60 |
| 2 | D-171 | `ac058eb` | 4 of 81 failed | `d4547e4` | 81 of 81 |
| 3 | D-173 | `b4b905f` | 5 of 29 failed | `472da28` | 29 of 29 |
| 4 | D-179 | `43e5993` | 1 of 41 failed | `a38c83a` | 41 of 41 |
| 5 | D-180 | `4f68045` | 1 of 46 failed | `48c7f75` | 46 of 46, all merge tests 149 of 149 |
| 6 | D-181 | `9a6ed08` | 7 of 31 failed | `67f1da9` | 31 of 31 |
| 7 | D-170 | `7444050` | 8 of 67 failed | `b688440` | 67 of 67 |

Every red count is the one the plan expected. In most cases the test failed on its assertion for the new behavior. Three upload rows of Task 2 failed because the workflow did not yet hold the text they change. In Task 7 the checksum test failed because the text file was not there yet.

Task 6 showed the gap itself: with the old reporter, a test file that stopped with code 0 ended the run with 0 and nothing on stderr.

## Checks after the last commit

- All script tests with the skip check, after a busy check: exit 0, `tests 1023, pass 1023, fail 0, skipped 0, todo 0`, stderr 0 bytes. The same run after Task 6 gave 1019 of 1019.
- `node tools/gates/workflow-rules.mjs`: exit 0.
- `node tools/gates/licenses.mjs`: exit 0.
- `git diff --name-only 10e5d37 HEAD`: the 15 files of the plan and no other.
- Added lines: 0 with a long dash, 0 with a local path.
- Commit hook and secret scan passed on all 14 commits.

One more check, not in the plan. The old gates from `10e5d37` and the new ones ran on the same random input:

| Input | Cases | Looser than before | Refused only by the new one |
|---|---|---|---|
| `options` of a container | 30,000 | 0 | 9,060 |
| `run` blocks | 30,000 | 0 fewer findings | 2 with more findings |
| Pull request text | 400,000 | 0 | 571 |

## The download of Task 7

- Address: `https://registry.npmjs.org/es-module-shims/-/es-module-shims-0.12.2.tgz`
- Version: 0.12.2
- SHA-512 of the package (base64), matched: `7t2gA8uj6ER+11GNKxKIkujmhtAZ2tN3ufqMjYYRkfRh7Gw7ZXc9k0JwEhmJNMV0EEe4Ul/7dUT8Rz1pLDuTDA==`
- SHA-256 of `package/LICENSE` without carriage returns, matched: `13dc18f97f767475f7ad48fdd12a2e45be30fb309c604730f406f625cf7d8f7f`
- Only that one file was read from it, in a new scratch folder. Nothing was installed or run. No lock file or package version changed.

**When Vite brings another Rolldown:** read the helper file `crates/rolldown_plugin_vite_module_preload_polyfill/src/module-preload-polyfill.js` and the README beside it in Rolldown's source at the new version. Compare the SHA-256 of the helper with `dd838b55e315f155e8a0093fdc4a80b2da5f069c433fc49a15b9962807791374`. When it is the same, change only the version in `shims` in `tools/gates/notices.mjs`. When it is not, check first whether the notice still fits.

## Decisions Made

None new. No open question below has an answer recorded.

## Open questions for the owner (not decided here, and none stops this plan)

**1. Name esbuild in the notices too?** Can wait until the first package upload, before plan 02-27. The script that ships starts with one short line that Rolldown adds. esbuild (MIT) has a helper with the same name and almost the same words, so the line very likely comes from there. D-170 names only Rolldown and es-module-shims.
- **A (recommended):** name esbuild too. Its notice is already in the `THIRD-PARTY-LICENSE` file of the installed Rolldown, so no download is needed. Then everything we know of is named.
- **B:** leave it out. It is one line, and Rolldown's own notice stands in the file.

Seen while building: that file holds an MIT notice of 2020 by the author of esbuild, but the word "esbuild" is not in it. The notices script does not read that file today.

**2. Which version shows for es-module-shims?** Can wait until the same upload. Neither Vite nor Rolldown says which version the code came from.
- **A (recommended, built here):** 0.12.2, the last version before Vite took the code. The kept text comes from that package.
- **B:** no version, but the words "part of rolldown 1.3.4". This claims nothing that nobody wrote down. It needs a small change in how the file prints a name.

**3. What happens when Vite brings another Rolldown?** Can wait until the first update of Vite. A Dependabot pull request for Vite then fails until someone has looked.
- **A (recommended, built here):** the test stops every new Rolldown version until the helper was read again. The price is a few minutes for each update of Vite, and one more commit on that pull request.
- **B:** compare only the helper itself. Then only a changed helper stops the update. It needs a check that searches the large program file of Rolldown after `npm ci`.
- **C:** no check. Then the notice can become wrong unseen.

**This is already due.** The open Dependabot pull request 9 brings vite 8.4.2. Its lock file, read through `gh` without changing anything, has Rolldown 1.4.0, not 1.3.4. With option A its script tests will fail once this work is under it, until the helper of 1.4.0 was read. The helper of 1.4.0 was not read here.

**4. Should the scan stop at once when the app ends?** Can wait.
- **A (recommended, built here):** no. The scan runs to its own end, and then the job fails with 70. The price is a few minutes of CI in a rare case.
- **B:** yes, stop the command right away. This saves the minutes, but stopping a Docker scan safely needs more code.

## Limits (what is not proven)

- **Workflow gate:** a `|` block is refused also when it has one line without a break behind it. That is the stricter side, as D-176 says it. The gate reads the subset of YAML that it knows, as before.
- **Upload:** proven only by the text of the workflow. The first real upload and the condition on GitHub are seen in plan 02-27. `actionlint` and `zizmor` are not on this PC.
- **with-app:** an app that hangs but does not end is not seen. An app that ends in the same moment as the command can count as up until the end. Proven on Windows. Linux is first seen in plan 02-24.
- **ZAP:** a name must be there, but it is not compared with the address that was scanned.
- **Script tests:** a file that stops so early that all its results are lost gets the line `no test ran in`, not the new one. Both fail and name the file. A file that never ends is not covered: the run then hangs until the time limit of the job. Proven with Node 24.21.0. Node 24.24.0 on CI is first seen in plan 02-24.
- **Notices:** the real run uses a build that was on this PC. The file in the package is first built on GitHub. The version test looks at the version of Rolldown, not at the helper itself.

## Deviations from Plan

The seven tasks were built as written. These points differ from the process or add to it:

- The RED evidence records of `tdd.md` were not written and `check tdd-red-evidence` was not run. The red counts and their reasons above are the record.
- The root guard ran inside the commit step before every commit, not also on its own before the first edit.
- The kept notice goes through the same check as a client package, so an empty kept file is a finding and no notices file is written.
- The random comparison of old and new gates was added.

## Known Stubs

None.

## Next Phase Readiness

- Plans 02-24, 02-25 and 02-27 see the parts that only CI can prove.
- Pull request 9 needs the helper of Rolldown 1.4.0 read before it can pass.
- `STATE.md`, `ROADMAP.md`, `REQUIREMENTS.md` and `PROJECT.md` were not changed, and this summary is not committed, as the plan says. The requirement ids above are copied from the plan; none was marked complete.

## Self-Check: PASSED

The 14 commits are in the history of HEAD, and the new file and this summary are there.

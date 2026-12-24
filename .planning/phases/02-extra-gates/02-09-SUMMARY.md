---
phase: 02-extra-gates
plan: "09"
subsystem: testing
tags: [ci, gate, package, notices, licenses, betterleaks, gitleaks]
status: complete
created: "2026-12-24T15:44:08-06:00"
updated: "2026-12-24T15:44:08-06:00"

requires: []
provides:
  - "`package-content.mjs` refuses a deploy package that misses a file, holds an extra or private one, or holds a value that a secret scanner finds (CI-03)"
  - "`notices.mjs` writes THIRD-PARTY-NOTICES.txt from the published `deps.json` and the client's `licenses.json`, or fails (CI-02 step 10)"
affects: [02-18, 02-20]

actuals:
  tokens: 15689
  tasks: 2
  commits: 5
commits: 5
plan_head_before: b77b49c934c19f09f2ec32a5057a8818e88c8531
plan_head_after: 2f11d2b26df156e9c2e99e7c221df3ed453ef367

tech-stack:
  added: []
  patterns:
    - "The package is scanned as plain-named copies, so no scanner rule that skips a name applies"

key-files:
  created:
    - tools/gates/package-content.mjs
    - tools/gates/package-content.test.mjs
    - tools/gates/notices.mjs
    - tools/gates/notices.test.mjs
    - tools/gates/license-texts/MIT.txt
    - tools/gates/license-texts/Apache-2.0.txt
  modified:
    - tools/gates/scan-text.mjs
    - tools/gates/scan-text.test.mjs

key-decisions:
  - "CI-03: the package check scans copies of the files, as scan-text.mjs does, because both scanners skip some names when they read a folder"
  - "CI-02: a failed notices run leaves no output file, so an older one cannot ship"

patterns-established: []

requirements-completed: []

coverage:
  - id: D1
    description: "A package with something missing, extra or private is refused"
    requirement: CI-03
    verification:
      - kind: unit
        ref: "tools/gates/package-content.test.mjs"
        status: pass
    human_judgment: false
  - id: D2
    description: "Both real scanners find a planted fake value in the package, and only the rule and file name are printed"
    requirement: CI-03
    verification:
      - kind: unit
        ref: "tools/gates/package-content.test.mjs#a planted value in the settings and in the database script is found by both scanners"
        status: pass
    human_judgment: false
  - id: D3
    description: "The notices file names every package of both lists with its license text, or the run fails"
    requirement: CI-02
    verification:
      - kind: unit
        ref: "tools/gates/notices.test.mjs"
        status: pass
    human_judgment: true
    rationale: "No real publish and no real licenses.json yet. Plan 20 makes the first real file. See Open questions about Tailwind"
  - id: D4
    description: "The standard MIT and Apache-2.0 texts are word for word, with no copyright line of their own"
    requirement: CI-02
    verification:
      - kind: unit
        ref: "tools/gates/notices.test.mjs#the standard texts are the published ones, with no copyright line of their own"
        status: pass
    human_judgment: false
---

# Phase 2 Plan 9: Package content check and notices file Summary

**Two gate scripts for the deploy package: one refuses a package with anything missing, extra or private, and one writes the notices of other people's work or fails.**

## Performance

- **Duration:** about 24 min by the clock, with one pause for a usage limit
- **Started:** 2026-12-24T15:19:48-06:00
- **Completed:** 2026-12-24T15:44:08-06:00
- **Tasks:** 2
- **Files:** 8

## What was built

- `node tools/gates/package-content.mjs <package folder>`: needed files (also not empty), banned names, links, a fixed top level, settings equal to the tracked file, no connection strings, then betterleaks and gitleaks. It exports `checkPaths` and `run`.
- `node tools/gates/notices.mjs <published folder> <licenses.json> <output>`: every package and runtime pack of the published `deps.json`, and every client entry. It exports `serverPackages`, `noticeOf` and `run`.
- `scan-text.mjs` now exports `scan` and `piecesOf`. What it does is unchanged.

## Task commits

1. **Task 1, red:** `adf9e1a` test(02-09): expect the content of the package
2. **Task 1, green:** `b0736be` feat(02-09): check the content of the package
3. **Task 2, red:** `c995bd6` test(02-09): expect the notices of what ships
4. **Task 2, test fix:** `8ad12b5` test(02-09): keep the license type apart from the entry kind in the sample
5. **Task 2, green:** `2f11d2b` feat(02-09): write the notices of what ships

## Where the standard texts came from

- **Apache-2.0:** `https://www.apache.org/licenses/LICENSE-2.0.txt`, copied unchanged. SHA-256 `cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30`. Its terms equal those in four installed npm packages (`playwright`, `playwright-core`, `expect-type`, `detect-libc`).
- **MIT:** the repo's `LICENSE` with only its copyright line taken out. The permission wording equals that of `react`, `react-dom` and `tailwindcss`.

## Check results

| Check | Result |
|-------|--------|
| Task 1 red: `node --test` on both files | 34 tests, 32 pass, 2 fail (module not found, `scan is not a function`) |
| Task 2 red: `node --test tools/gates/notices.test.mjs` | failed, module not found |
| `node --test "tools/gates/scan-text.test.mjs" "tools/gates/package-content.test.mjs"` | exit 0, 89 pass, 0 fail, 0 skipped |
| `node --test "tools/gates/notices.test.mjs"` | exit 0, 48 pass, 0 fail, 0 skipped |
| `node --test "tools/**/*.test.mjs"` | exit 0, 553 pass, 0 fail, 0 skipped, no warning |
| `private-details.mjs --history` | exit 0 |

Two extra runs on real files, not asked by the plan:

- `notices.mjs` on the real package cache: 60 packages, 0 findings. The input was the existing Release build's `deps.json` with two runtime packs added by hand, and a client list made from `react`, `react-dom` and `scheduler`.
- `package-content.mjs` on a stand-in package of real build files: 154 files, 1 finding, `app/appsettings.Development.json`. The scanners raised no false alarm.

## Not proven yet

- The tests on the Linux runner in CI.
- A real self-contained publish. The script expects runtime packs in `deps.json` as `runtimepack.<name>/<version>` with the type `runtimepack`. No example was found on this PC. Plan 20 must see the .NET runtime named in the notices.
- A real `licenses.json`. Plan 18 adds the report build. Its fields were read in the Vite 8.4.1 source.
- A real package. That is plan 20.

## Deviations from Plan

### Auto-fixed issues

**1. [Rule 2 - Missing critical] The package is scanned as plain-named copies**
- **Found during:** Task 1
- **Issue:** Read as a folder, both scanners skipped a planted value in `.svg`, `jquery*.js`, `node_modules` and `package-lock.json`. The package's web folder can hold such files.
- **Fix:** Each file is copied in pieces to a plain name, as `scan-text.mjs` does. So `piecesOf` is exported too. The plan named only `scan`.
- **Files modified:** `tools/gates/package-content.mjs`, `tools/gates/scan-text.mjs`
- **Commit:** `b0736be`

**2. [Rule 1 - Bug] A fault in the test sample**
- **Found during:** Task 2
- **Issue:** The sample used `type` for two different things, so two tests failed.
- **Fix:** The entry kind is now `kind`.
- **Commit:** `8ad12b5`

---

**Total deviations:** 2 auto-fixed. **Impact:** no scope change.

## Limits

- Compiled programs (`.dll`, `.exe`) are not scanned. Neither scanner reads them.
- For a client package, only the license file that Vite lists is shown, not a separate NOTICE file.
- The two sentences at the top of the notices file are new wording. The owner may change them.

## Open questions for the owner

Neither is decided here.

**1. A publish also copies `appsettings.Development.json`, and the check refuses it.** It is in the Release build. A publish copies it by default, which was not run here. Plan 20's first package will fail on it.
- **A (recommended):** one setting in `OLMCP.Server.csproj` keeps it out of every publish, the one by hand too.
- **B:** the package job deletes it after the publish.

**2. Tailwind CSS will be missing from the notices.** Its CSS ships, with a one line banner that names it and MIT. Vite 8.4.1 lists only packages that are in the script files, read in its source. So `licenses.json` will not name `tailwindcss`, and the banner does not hold the MIT notice.
- **A (recommended):** `notices.mjs` also reads a short fixed list of style packages from `node_modules`, with a test, before plan 20.
- **B:** plan 18 makes the report build put it into `licenses.json`.
- **C:** accept the banner alone. It does not meet the MIT terms in full.

## Proposals, not built

- Allow only `migrations.sql` under `database/`. Today another file there, such as a backup, passes the check.
- Let `notices.mjs` fail when the list holds no runtime pack, so the .NET runtime cannot drop out unseen.

## Next

Ready for 02-10. Plan 02-03 is still open and waits for the owner.

## Self-Check: PASSED

The five commits are on this branch, and the listed files are on disk.

---
phase: 03-design-system-shells-and-early-deploy
plan: "07"
subsystem: testing
tags: [size-budget, vite-manifest, admin-code, ci-gate]
requires:
  - phase: 03-design-system-shells-and-early-deploy
    provides: "Plan 01: the home page as a part that loads on demand"
provides:
  - "The public limit of 150 KB counts the home page's files (D-262)"
  - "A list of start files for each limit, ready for the first admin file"
  - "A check that fails when a public file holds admin code, by file name or by words"
affects: [03-20, 03-24, 03-26, 03-30]
estimate:
  tokens: 35000
actuals:
  tokens: 6491
  tasks: 2
  commits: 4
commits: 4
plan_head_before: 438a97ab85a41a085dcb4de3f4d603d387711670
plan_head_after: a20fb3483bf48ddd17b3fc5f277c141e9ada69de
tech-stack:
  added: []
  patterns:
    - "A built file is admin code when its source is under src/modules/admin/ or is src/layouts/AdminLayout.tsx"
    - "Only the files that index.html loads at once may reach admin code, and only with import()"
key-files:
  created: []
  modified:
    - tools/gates/size-budgets.mjs
    - tools/gates/size-budgets.test.mjs
key-decisions:
  - "No new ruling was needed"
  - "The admin size is also given the scripts that index.html loads by itself, since an admin visit downloads them too (D-164)"
  - "The words are also searched in those page scripts"
  - "A public page that sits inside the first load of index.html may not import() admin code either"
requirements-completed: []
coverage:
  - id: D1
    description: "The home page and its static imports count in the public limit, each file once"
    verification:
      - kind: unit
        ref: "node --test tools/gates/size-budgets.test.mjs"
        status: pass
      - kind: other
        ref: "node tools/gates/size-budgets.mjs TestResults/client-report OLMCP.Server/wwwroot"
        status: pass
    human_judgment: false
  - id: D2
    description: "The first admin file is refused unless all three admin start files are built"
    verification:
      - kind: unit
        ref: "tools/gates/size-budgets.test.mjs#one admin file needs all three admin start files"
        status: pass
    human_judgment: false
  - id: D3
    description: "Admin code or admin words in a public file fail the check and are named"
    requirement: NET-04
    verification:
      - kind: unit
        ref: "node --test tools/gates/size-budgets.test.mjs"
        status: pass
    human_judgment: false
duration: 7min
completed: 2026-12-27
status: complete
created: "2026-12-27T21:18:10-06:00"
updated: "2026-12-27T21:18:10-06:00"
---

# Phase 3 Plan 07: Right files for the size limits, no admin code in public files Summary

**The size check now counts the home page toward the public limit (99,454 of 150,000 bytes) and fails when a public file holds admin code**

## Performance

- **Duration:** about 7 min after the reading
- **Started:** 2026-12-27T21:11:45-06:00
- **Completed:** 2026-12-27T21:18:10-06:00
- **Tasks:** 2
- **Files changed:** 2

## Accomplishments

- Public start files: `index.html` and the home page. Admin start files: `index.html`, the admin layout and the dashboard page.
- While no built file belongs to the admin portal, the output says the admin size is not counted.
- A new second check, `checkAdminCode`, follows all imports from `index.html` and every public page, and searches those files for "Parish website" and "Users and Roles".

## Public size

Output on the present build:

```
admin code: public files searched: 4, findings: 0
public (index.html, src/modules/public/pages/HomePage.tsx): 99.5 KB of first-load JavaScript, limit 150 KB, files: 2
admin: not counted, no built file belongs to the admin portal
```

The exact public size is 99,454 bytes, with the home page counted. The limits are unchanged.

## The three planted samples

Each ended with 1:

| Sample | Message |
|---|---|
| Direct import | `src/modules/public/pages/HomePage.tsx leads to admin code: src/modules/admin/pages/DashboardPage.tsx` |
| Import over a shared file | `src/modules/public/pages/HomePage.tsx leads to admin code: src/layouts/AdminLayout.tsx` |
| Words in a shared file | `src/modules/public/pages/HomePage.tsx leads to the admin words "Parish website" in shared.js` |

## Trials on real builds

The test samples use hand-written file lists, so the check was also tried on real Vite builds. The trial files were removed, and none was committed.

- Admin layout and dashboard loaded with `import()` from the router: ended with 0. Public 99.6 KB, admin 99.7 KB.
- The home page imports the dashboard: ended with 1 and named both.
- "Parish website" in a part shared by the home page and the admin layout: ended with 1 and named the shared file.
- An admin file without those words, imported only by the home page: **ended with 0**. Lint refused it. See "Known limit".

## Known limit

The build folds an admin file that only a public page imports into that page's own file. It then has no name in the list of built files, so this check sees it only when it holds one of the two phrases. The lint rule of Plan 03 refuses such an import, and CI runs lint. This is the third part of the proof in the research (Pattern 7). Nothing was changed for it.

## Task Commits

1. **Task 1, failing tests** - `9e6fd90` (test)
2. **Task 1, the start file lists** - `a3a980f` (feat)
3. **Task 2, planted samples** - `eb2cac0` (test)
4. **Task 2, the admin code check** - `a20fb34` (feat)

## TDD record

- Task 1 RED (`9e6fd90`): 26 passed, 6 failed. The evidence check gave `RED_EVIDENCE_OK` for the home page count test, which failed on its own assertion.
- Task 1 GREEN (`a3a980f`): 32 passed.
- Task 2 RED (`eb2cac0`): 32 passed, 11 failed. The evidence check gave `RED_EVIDENCE_OK` for the direct import sample, which the check still accepted.
- Task 2 GREEN (`a20fb34`): 43 passed. No refactor commit.

## Checks and results

| Check | Result |
|---|---|
| `node --test tools/gates/size-budgets.test.mjs` | 43 passed, 0 skipped |
| All script tests, as CI runs them | 1436 passed, 0 skipped |
| Client build, report build, size check | ended with 0, no warning or error line in the build output |
| Client typecheck, lint, format:check | clean |
| Client tests | 81 passed, 3 expected fail (84) |
| Prettier on the two changed files | clean |

Not run: the server build and tests, the browser tests and CI. No server or client file changed, and nothing was pushed.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Four older tests read the end of the whole output**
- **Found during:** Task 1
- **Issue:** They anchored `files: N` to the end of the output, and the new admin line follows it.
- **Fix:** They now read the end of the line. They check the same thing.
- **Files modified:** `tools/gates/size-budgets.test.mjs`
- **Commit:** `a3a980f`

### Old rule replaced

Before, a built file under any folder named `admin` was a finding. Now "admin code" means what the plan says: files under `src/modules/admin/` and the admin layout. A file in some other `admin` folder is no longer reported by name.

**Total deviations:** 1 auto-fixed (blocking).
**Impact on plan:** None on scope.

## Issues Encountered

None.

## Known Stubs

None.

## Next Phase Readiness

- Plan 20 must add `src/layouts/AdminLayout.tsx` and `src/modules/admin/pages/DashboardPage.tsx` together. One without the other ends with 2.
- The router must load them with `import()`. The trial build shows that this passes.
- NET-04 stays open. Plans 20 and 30 also list it.

## Self-Check: PASSED

The two changed files and the four commits were found.

---
phase: 03-design-system-shells-and-early-deploy
plan: "03"
subsystem: ui
tags: [fetch-client, typed-errors, sign-in-refresh, oxlint, no-restricted-imports, lucide-react]
requires:
  - phase: 01-core-gates
    provides: "The client test setup, Oxlint and the script test gates"
provides:
  - "One client over fetch in core/api with a 15 second limit, cancel and one typed error"
  - "Steps before and after a call, and one shared sign-in refresh with a stand-in"
  - "Lint rules: fetch only in core/api, icons only from lucide-react, no admin imports outside admin folders"
  - "tools/gates/lint-rules.check.mjs, which plants files and runs in the web job of CI"
affects: [03-07, 03-08, 03-20, 03-30, "Phase 5 sign-in"]
estimate:
  tokens: 45000
actuals:
  tokens: 10057
  tasks: 3
  commits: 6
commits: 6
plan_head_before: e7377bb9b26aacb8819c32b30a1c5abc119d046a
plan_head_after: 7757e0fe431fcace3cb8e649b8c99efd81e1266f
tech-stack:
  added: []
  patterns:
    - "A service calls api.request with a read function that checks the answer's shape"
    - "Lint overrides replace a rule, so each one repeats the icon restrictions"
    - "A check that needs the client's packages is named *.check.mjs and runs after npm ci"
key-files:
  created:
    - olmcp.client/src/core/api/client.ts
    - olmcp.client/src/core/api/client.test.ts
    - olmcp.client/src/core/api/errors.ts
    - olmcp.client/src/core/api/errors.test.ts
    - tools/gates/lint-rules.check.mjs
  modified:
    - olmcp.client/.oxlintrc.json
    - .github/workflows/ci.yml
    - tools/gates/workflow-content.test.mjs
key-decisions:
  - "A seventh error kind, rejected, covers the other refusals such as 400, 409 and 429"
  - "A cancel by the caller rejects with the caller's own reason, not with an ApiError"
  - "The 15 second limit covers the whole call, a sign-in refresh and the second try included"
  - "The admin import rule covers every file outside the admin folders"
requirements-completed: []
coverage:
  - id: D1
    description: "One client: address under /api/v1, JSON, 15 second limit, cancel and typed errors, sent once only"
    requirement: NET-01
    verification:
      - kind: unit
        ref: "olmcp.client/src/core/api/client.test.ts"
        status: pass
      - kind: unit
        ref: "olmcp.client/src/core/api/errors.test.ts"
        status: pass
    human_judgment: false
  - id: D2
    description: "Steps around a call, and one refresh shared by calls that are refused together"
    requirement: NET-01
    verification:
      - kind: unit
        ref: "olmcp.client/src/core/api/client.test.ts#three calls refused at the same time share one refresh"
        status: pass
    human_judgment: false
  - id: D3
    description: "Lint refuses fetch outside core/api"
    requirement: NET-02
    verification:
      - kind: integration
        ref: "tools/gates/lint-rules.check.mjs"
        status: pass
    human_judgment: false
  - id: D4
    description: "Lint refuses other icon packages, the whole lucide-react set and deep imports into it"
    requirement: WEB-06
    verification:
      - kind: integration
        ref: "tools/gates/lint-rules.check.mjs"
        status: pass
    human_judgment: true
    rationale: "An on-demand import() of the whole set is not refused. See Known limits"
  - id: D5
    description: "Lint refuses admin imports in public and shared files, and the router may load them with import()"
    requirement: NET-04
    verification:
      - kind: integration
        ref: "tools/gates/lint-rules.check.mjs"
        status: pass
    human_judgment: false
duration: 11min
completed: 2026-12-27
status: complete
created: "2026-12-27T20:31:26-06:00"
updated: "2026-12-27T20:32:18-06:00"
---

# Phase 3 Plan 03: Server client and lint rules Summary

**One `fetch` client with a 15 second limit, typed errors and a shared sign-in refresh, held in place by three lint rules that are each proven with planted files**

## Performance

- **Duration:** about 11 min
- **Started:** 2026-12-28T02:20:59Z
- **Completed:** 2026-12-28T02:31:26Z
- **Tasks:** 3
- **Files modified:** 8

## Accomplishments

- `core/api/client.ts` exports `createClient()` and the shared `api`. `request` sends and reads JSON under `/api/v1`, and refuses any address that could name another site.
- Every failed call ends as one `ApiError` with a kind: unreachable, too-slow, refused, not-found, rejected, server or wrong-shape. Title, detail and field errors of problem details are fields of it.
- `beforeCall`, `afterCall` and `onSignInExpired` are ready. No real sign-in address, token or cookie name is in the code.
- Lint now refuses `fetch` outside `core/api`, icons from other sources and admin imports outside the admin folders. CI runs 54 planted cases.

## Requirements

- **NET-01 stays open** until Phase 5 adds the real sign-in refresh (D-310). Its status stays "Deferred".
- **NET-02 stays open** (D-319). The rule is in place. The two service folders come with the first real calls.
- **WEB-06 and NET-04 are not ticked yet.** Later plans in this phase also declare them, so `requirements.ready-ids` blocks both.
- `REQUIREMENTS.md` was not changed.

## Task Commits

1. **Task 1: typed errors, address, JSON, time limit, cancel** - `2e38009` (test), `c732323` (feat)
2. **Task 2: steps and sign-in refresh** - `e3d8d5e` (test), `b285c33` (feat)
3. **Task 3: three lint rules** - `4042672` (test), `7757e0f` (feat)

## TDD Gate Compliance

Each task has a failing test commit before its code commit. The test commits of tasks 1 and 2 hold empty shells of the code, so the tests run and fail on their checks.

| Task | Target test | Before the code | Evidence check | Reading of it |
|---|---|---|---|---|
| 1 | `no connection gives "unreachable"` | 33 of 34 failed | `RED_EVIDENCE_OK` | The call did not fail, which is the planned check |
| 2 | `three calls refused at the same time share one refresh` | 11 failed, 36 passed | `RED_EVIDENCE_OK` | No refresh ran |
| 3 | `no-restricted-globals refuses in src/modules/public/services/news.ts` | 43 of 54 failed, the 11 allowed cases passed | `RED_EVIDENCE_OK` | The bad file was accepted |

The check first rejected the whole report of task 1 as malformed, because Vitest prints some values over several lines. The target test was run again alone, and that report passed.

## Verification

All run on the final code, with these results:

| Command | Result |
|---|---|
| `npm --prefix olmcp.client run test -- src/core/api` | 2 files, 47 passed |
| `npm run test:coverage` (all client tests) | 11 files, 81 passed, 3 expected fails that were there before. Lines 100%, branches 96.72% |
| `npm run typecheck`, `lint`, `format:check` | All exit 0, no warnings |
| `node --test tools/gates/lint-rules.check.mjs` with the no-skips reporter | 54 passed, 0 skipped |
| `node --test tools/gates/workflow-content.test.mjs` | 117 passed |
| `node tools/gates/workflow-rules.mjs` | exit 0 |
| `node --test "tools/**/*.test.mjs"` with the no-skips reporter | 1383 passed, 0 failed, 0 skipped |
| `node tools/gates/client-layout.mjs` | exit 0 |

Not run: the server tests (no server file changed), the browser tests, the build, the size check, and the workflow itself on GitHub (nothing was pushed).

## Decisions Made

No new ruling was needed. The choices in `key-decisions` are inside the plan's rulings, and each can be changed cheaply now because nothing calls the client yet.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical] A kind for the other refusals**
- **Found during:** Task 1
- **Issue:** The plan's kinds had no place for 400, 409 or 429, although field errors come with 400.
- **Fix:** Added `rejected`, and kept the status number on the error.
- **Files:** `errors.ts`
- **Commit:** `c732323`

**2. [Rule 1 - Bug] A late refusal would start a second refresh**
- **Found during:** Task 2
- **Issue:** A 401 that arrives after the shared refresh has ended would refresh again.
- **Fix:** A call notes how many refreshes had ended when it went out, and reuses a later result.
- **Files:** `client.ts`
- **Commit:** `b285c33`

**3. [Rule 2 - Missing critical] A refresh that hangs**
- **Found during:** Task 2
- **Issue:** One refresh that never ends would block every later one.
- **Fix:** The refresh has its own 15 second limit, and the call's limit covers the wait for it.
- **Files:** `client.ts`
- **Commit:** `b285c33`

**4. [Rule 2 - Missing critical] The new CI step could skip a test unseen**
- **Found during:** Task 3
- **Issue:** The plain command of the plan does not fail on a skipped test (D-84).
- **Fix:** The step also uses `tools/gates/no-skips.mjs`.
- **Files:** `ci.yml`, `workflow-content.test.mjs`
- **Commit:** `4042672`, `7757e0f`

**5. [Rule 2 - Missing critical] The admin rule covers more files than listed**
- **Found during:** Task 3
- **Issue:** The listed folders left out `App.tsx`, `main.tsx`, `lib`, `utils`, `types` and other layout files. All of them can reach the public bundle.
- **Fix:** The rule covers every file. Only `modules/admin` and `layouts/Admin*` are left out.
- **Files:** `.oxlintrc.json`
- **Commit:** `7757e0f`

**Total deviations:** 5 auto-fixed (1 bug, 4 missing critical). None adds a package or changes a ruling.

## Known limits

- `import('lucide-react')` on demand loads the whole set and is **not** refused. The installed rule cannot refuse it and still allow imports by name. The normal forms (`import * as`, `{ icons }`, `export *`, deep paths) are refused.
- Other icon packages are known by their names: the `lucide` variants, and names with `icon`, `feather`, `fortawesome`, `phosphor` or `symbols`. A package with another name passes lint. It would still need the owner's yes to be installed (D-260).
- When a caller expects a value, an empty answer (204) is "wrong shape". Without a `read` function it returns nothing.

## Issues Encountered

- The type-aware linter is not found from a temporary folder. The check links the client's `node_modules` into that folder and removes only the link afterwards.
- Oxlint's import rule also refuses `import()`, unlike ESLint. The rule for `core/routes` uses `importNamePattern`, which lets `import()` through and still refuses every static form.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Services call `api.request`. The first real public and admin services complete NET-02.
- **For Phase 5:** pass the real refresh to `api.onSignInExpired`. The refresh call itself must use a second client from `createClient()`. Through `api` it would wait for itself until the time limit.
- Plan 07 still checks the built files for admin code (NET-04).

---
*Phase: 03-design-system-shells-and-early-deploy*
*Completed: 2026-12-27*

## Self-Check: PASSED

The 5 new files and the 6 task commits were found.

---
phase: 03-design-system-shells-and-early-deploy
plan: "34"
created: "2026-12-29T07:58:00-06:00"
updated: "2026-12-29T08:38:30-06:00"
status: complete
subsystem: ui
tags: [react-router, tanstack-query, lazy-loading, load-error, early-loading, data-saver, accessibility]
requires:
  - phase: 03-design-system-shells-and-early-deploy
    provides: MessagePage, the root layout and the 13 public addresses (03-16), useArrival and Announcer (03-12), Button and buttonClasses (03-10), @tanstack/react-query 5.108.7 (03-08, D-322)
provides:
  - A load error with "Try again" on every page route, with a 15 second limit
  - PageLink, the one link inside the app, which loads its page and its data early
  - PageAddress, a type that refuses outside addresses
  - queryClient, with no retry and no waiting offline, and ReadingQuery, the options of a service that only reads
affects: [03-18, 03-20, 03-21, 03-22, 03-24, 03-26, 03-30, 03-35]
# Measured from plan_head_before to plan_head_after. Plans run between the halt and the finish are inside.
commits: 19
plan_head_before: 124130419a284da59f80e38321e334c7fd6b9e8f
plan_head_after: cce9b32d39206df76809160553d8df53b34de534
actuals:
  tokens: 12857
  tasks: 2
  commits: 11
tech-stack:
  added: []
  patterns:
    - "A page file loads through the route's loader (lazyPage), never through the router's lazy"
    - "Every link inside the app is PageLink"
    - "A new page file is added to pageFiles.ts, which the routes and PageLink share"
    - "A reading service gives a plain object that fits ReadingQuery, used by both useQuery and PageLink"
key-files:
  created:
    - olmcp.client/src/core/routes/lazyPage.ts
    - olmcp.client/src/core/routes/LoadError.tsx
    - olmcp.client/src/core/routes/openFresh.ts
    - olmcp.client/src/core/routes/PageLink.tsx
    - olmcp.client/src/core/routes/pageFiles.ts
    - olmcp.client/src/core/api/queryClient.ts
    - olmcp.client/e2e/loadError.spec.ts
  modified:
    - olmcp.client/src/App.tsx
    - olmcp.client/src/core/routes/router.tsx
    - olmcp.client/src/core/routes/pageList.ts
    - olmcp.client/src/hooks/useArrival.ts
    - olmcp.client/src/layouts/PublicLayout.tsx
    - olmcp.client/src/modules/public/pages/NotFoundPage.tsx
    - olmcp.client/vite.config.ts
    - olmcp.client/e2e/support/watch.ts
key-decisions:
  - "A page file loads through the route's loader, because after a failed lazy part React Router 8.5.4 draws only the root"
  - "When the one more try fails, the page is opened fresh at once, with no second press (reading of D-307)"
  - "Focus reads the load error's heading and the polite line reads the second sentence, so nothing is said twice"
  - "A failed early read is removed from the store, so the next page reads for itself (reading of D-322: removing is not a query reset)"
  - "Saves get the same two settings as reads, so a save never waits offline to be sent later"
  - "A reading service is a plain object: the link's type refuses select, initialData and a save"
requirements-completed: []
coverage:
  - id: D1
    description: "A page that cannot load, takes 15 seconds or breaks while drawn shows the message with Try again, under the same header"
    verification:
      - kind: automated_ui
        ref: "olmcp.client/src/core/routes/LoadError.test.tsx"
        status: pass
      - kind: e2e
        ref: "olmcp.client/e2e/loadError.spec.ts"
        status: pass
    human_judgment: false
  - id: D2
    description: "Try again tries once; a second failure in a row opens the address fresh from the server"
    verification:
      - kind: e2e
        ref: "olmcp.client/e2e/loadError.spec.ts#a second failure in a row opens the same address fresh from the server"
        status: pass
    human_judgment: false
  - id: D3
    description: "A link loads its page on pointer, focus and touch, not with data saver or 2G, and quietly"
    verification:
      - kind: automated_ui
        ref: "olmcp.client/src/core/routes/PageLink.test.tsx"
        status: pass
      - kind: e2e
        ref: "olmcp.client/e2e/loadError.spec.ts#a failed early load shows nothing, and the click after it works"
        status: pass
    human_judgment: false
  - id: D4
    description: "Nothing is tried again by itself: not after a failure, offline, on focus, when back online or when shown again"
    verification:
      - kind: unit
        ref: "olmcp.client/src/core/api/queryClient.test.ts"
        status: pass
      - kind: automated_ui
        ref: "olmcp.client/src/App.test.tsx#every page inside the router has the app's query client"
        status: pass
    human_judgment: false
  - id: D5
    description: "A link reads its page's data early with the rules of D3, and a service that changes data does not fit"
    verification:
      - kind: automated_ui
        ref: "olmcp.client/src/core/routes/PageLink.test.tsx (stand-in services)"
        status: pass
      - kind: other
        ref: "npm run typecheck: five @ts-expect-error lines in PageLink.test.tsx"
        status: pass
    human_judgment: false
  - id: D6
    description: "The load error in Firefox and Safari, and with a real screen reader"
    verification: []
    human_judgment: true
    rationale: "Only Chromium runs on this PC, and no screen reader was used"
duration: 48min
completed: 2026-12-29
---

# Phase 3 Plan 34: Load error and early loading Summary

**A page that cannot load says so and offers "Try again", every link in the app loads its page and its data early, and nothing is tried again by itself.**

## Performance

- **Duration:** about 48 min in two runs (33 and 15)
- **Completed:** 2026-12-29T08:38:30-06:00
- **Tasks:** 2 of 2
- **Files changed:** 23

## Accomplishments

- Every page route, "page not found" included, has the load error. The header stays and works. The tab keeps the page's own name. No detail of the fault is shown.
- "Try again" is busy until the answer and tries once. When that fails too, the same address is opened fresh from the server.
- `PageLink` replaces the router's link everywhere. In app code, a search finds the router's own link in `PageLink.tsx` only.
- The query client is around the router. It does not retry, does not wait offline, and does not read again on focus, when back online or when a failed page is shown again. Saves are not retried and do not wait offline either.
- `PageLink` takes `reads`, the options of a reading service, and reads them on pointer, focus and touch. Not with data saver or 2G. A failure is silent.
- No page has data yet. Early reading is proven with stand-in services in tests only.
- First-load JavaScript of the public pages is **109.7 KB** of 150 (before the query client: 102.6).
- No package was added. `npm run build:report` and the notices check now name `@tanstack/react-query` and `query-core` (52 packages, 0 findings).

## Task Commits

First run, 2026-12-29:

1. **Task 1** - `e77834f` (test), `1d32632` (feat)
2. **Task 2, links** - `8a5918d` (test), `69f2bc4` (feat)
3. **More tests** - `3e5c328` (built app), `f10d648` (address table), `588d329` (address with a `#` part)

Second run, after D-322:

4. **Task 2, query settings** - `b1a3959` (test), `8db8560` (feat)
5. **Task 2, early data** - `db1f1e0` (test), `cce9b32` (feat)

## Checks run, on the final code

| Check | Result |
|---|---|
| `npm run test:coverage` | 32 files, 336 passed, 3 expected fail (older tests of the console rule), 0 skipped. Lines 100%, branches 98.64%. No warning |
| `typecheck`, `lint`, `format:check` | exit 0, no warning |
| `npm run build`, `build:report` | exit 0, no warning |
| `npm run e2e` (published app, Chromium desktop and phone) | 132 passed, 0 failed, 0 skipped |
| Script tests with the no-skips reporter | 1611 passed, 0 failed, 0 skipped |
| `lint-rules.check.mjs` | 54 passed, 0 skipped |
| Licenses (lock files and installed), package age | 258 npm packages 0 failed; 369 packages 0 failed for age |
| Size, theme and client layout checks | exit 0. 109.7 KB, 116 tokens, 0 findings |
| Notices on a fresh publish | 52 packages, 0 findings |

Not run: server tests (no server file changed), Firefox and WebKit, Lighthouse, a screen reader, and CI on GitHub (nothing is pushed). Nobody has looked at the load error by eye.

## TDD Gate Compliance

| Part | Target test | Before the code | Evidence check | Reading of it |
|---|---|---|---|---|
| Load error | `at 15 seconds a page counts as failed` | 13 failed, 41 passed | `RED_EVIDENCE_OK` | Nothing failed at 15 seconds, the planned check |
| Early page load | `focus on it starts the load of its page once, before any click` | 10 failed, 39 passed | `RED_EVIDENCE_OK` | Nothing loaded on focus, the planned check |
| Query settings | `offline, a read runs and fails instead of waiting` | 6 failed, 0 passed | `RED_EVIDENCE_OK` | With the default client the read paused, the planned check |
| Early data | `focus on it starts the read of its page's data once, before any click` | 6 failed, 15 passed | `RED_EVIDENCE_OK` | Nothing was read before the click, the planned check |

All ran against stand-ins that were not committed. Against a loose stand-in type, all five `@ts-expect-error` lines were reported as unused. The `App.tsx` test failed for the missing provider ("No QueryClient set"). The tests of the three "more tests" commits of the first run were written after the code.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The router's `lazy` cannot show a load error**
- **Found during:** Task 1
- **Issue:** React Router 8.5.4 draws only the root for as long as a matched route still has a `lazy` part, and a failed `lazy` keeps it. The header and the message were both gone.
- **Fix:** `lazyPage` gives each page route a `loader` that loads the file, and one shared component that draws it. The loader loads page code only, no data.
- **Commit:** `1d32632`

**2. [Rule 1 - Bug] A page file that came at once left the button busy for ever**
- **Found during:** Task 1
- **Fix:** The loader holds the page until the message has drawn "loading".
- **Commit:** `1d32632`

**3. [Rule 1 - Bug] A failed early read would have spoiled the click after it**
- **Found during:** Task 2
- **Issue:** The query client stores a failure, and with `retryOnMount: false` the next page showed it without reading.
- **Fix:** A failed early read is removed from the store when no page shows it and it holds no data.
- **Commit:** `cce9b32`

**4. [Rule 1 - Bug] A passing pointer could read again for the open page**
- **Found during:** Task 2
- **Issue:** Pointing at the link of the open page read its failed data again, with no press (D-266).
- **Fix:** Nothing is read early while a page shows the same data.
- **Commit:** `cce9b32`

**5. Smaller changes**
- Saves got `retry: false` and `networkMode: 'always'` too.
- `LoadError` takes the page's title as a prop, so the routes use `errorElement`.
- Files beyond the plan's list: `openFresh.ts`, `pageFiles.ts`, `useArrival.ts`, `pageList.ts`, `vite.config.ts`, `NotReadyPage.test.tsx`.
- The browser test watch has one new call, `expectFailedScript`.
- Not needed after all: `PublicLayout` and the not found page were changed in the first run, so nothing more there.

**Total:** 4 auto-fixed, plus the smaller changes. No change of scope.

## Issues Encountered

- **A flaky test, fixed.** `a page that waits for an early read shows its failure, and reads once` failed about one time in three when run alone. It failed the read before the page had joined it, so the page read for itself. The test now waits for the page. After that: 12 runs alone and 10 runs of the whole file, all passed.
- **The shared mouse.** It can rest where a link appears, which starts an early read. The `PageLink` tests drop what that started.
- In the first run a stray command hung for a few minutes. That one process was stopped by its id.
- A browser writes its own console line when a file fails to load, also for an early load. The app writes nothing.

## Open for the owner

The two questions of the first run ("Try again" with no connection, and when the fresh open happens) are already parked. New, from this run:

**1. A link's type cannot see what a service sends.** It refuses a save, `select` and `initialData`. A reading service that sent a change inside its read function would still fit.
- A (recommended): with the first real service, make services through one helper in `core/api` that can only send GET.
- B: leave it to review.

**2. How long early data counts as fresh.** No time is set. The page shows the early data at once and reads it again in the background, so a visit costs two reads.
- A (recommended): each service sets its own time when the first page with data is built, for example 30 seconds.
- B: one time for the whole app.
- C: none. Every visit reads fresh.

**3. Removing a failed early read.** D-322 allows no query reset. Removing one empty stored failure was read as not being a reset, as sign-out also removes data.
- A (recommended): keep it.
- B: remove nothing. A failed early read then shows the load error on the next page without a read of its own.

**B-46 still applies.** While "Try again" is busy, a screen reader is told and nothing changes to the eye.

## Notes for later plans

- **Plan 18:** build menu links with `PageLink`. An address is a `PageAddress`, and `pageList` entries already have that type.
- **Plan 20:** load the admin layout and pages with `lazyPage`, **not** the router's `lazy`. Add their files to `pageFiles.ts`. The load error in the white admin panel is not built: there is no admin layout yet.
- **Plan 26:** the skeleton 200 ms after "Try again" or a link is not built (B-47). During a try, `useRevalidator().state` is "loading" and the message stays.
- **First page with data:**
  - A service gives `{ queryKey, queryFn, staleTime? }` typed `ReadingQuery`. TanStack's `queryOptions()` result does not fit, because its type allows `select` and `initialData`.
  - A failed read reaches the load error only when the page sends it there. "Try again" must then call the query's `refetch()`, and no reset.
  - Draw stored data before an error. After a failed early refresh the query says "error" while it still holds the old data.
  - The mark of a press is dropped once a page is drawn. A page that draws and then fails on its data would count each failure as the first.
  - `PageLink` takes one `reads`. A page with several needs it widened.
- **Sign-out (Phase 5):** call `queryClient.clear()` (D-322).

## Browsers not checked

The browser tests of the load error were run in Chromium only. The weekly run on GitHub adds Firefox and WebKit. There the new tests may fail: those browsers may keep a failed page file and word their console lines differently. In such a browser "Try again" fails once more and the fresh open loads the page.

## Requirements

`requirements ready-ids` was asked about LOAD-03, LOAD-04 and WEB-06. Later plans of this phase declare all three, so none is marked here.

## Known Stubs

None added.

## Threat Flags

None. The load error shows fixed words only (T-03-33). Early loading only reads.

## User Setup Required

None.

---
*Phase: 03-design-system-shells-and-early-deploy*
*Completed: 2026-12-29*

## Self-Check: PASSED

The seven created source files exist, and the eleven commits of this plan are in the branch history.

---
phase: 03-design-system-shells-and-early-deploy
plan: "34"
created: "2026-12-29T07:58:00-06:00"
updated: "2026-12-29T07:58:00-06:00"
status: halted
subsystem: ui
tags: [react-router, lazy-loading, load-error, early-loading, data-saver, accessibility]
requires:
  - phase: 03-design-system-shells-and-early-deploy
    provides: MessagePage, the root layout and the 13 public addresses (03-16), useArrival and Announcer (03-12), Button and buttonClasses (03-10)
provides:
  - A load error with "Try again" on every page route, with a 15 second limit
  - PageLink, the one link inside the app, which loads its page early
  - PageAddress, a type that refuses outside addresses
affects: [03-18, 03-20, 03-21, 03-22, 03-26, 03-35]
actuals:
  tokens: 9708
  tasks: 1
  commits: 7
commits: 7
plan_head_before: 124130419a284da59f80e38321e334c7fd6b9e8f
plan_head_after: 588d329a8b1ac0e2c6e79ad508ea74fd31977150
tech-stack:
  added: []
  patterns:
    - "A page file loads through the route's loader (lazyPage), never through the router's lazy"
    - "Every link inside the app is PageLink"
    - "A new page file is added to pageFiles.ts, which the routes and PageLink share"
key-files:
  created:
    - olmcp.client/src/core/routes/lazyPage.ts
    - olmcp.client/src/core/routes/LoadError.tsx
    - olmcp.client/src/core/routes/openFresh.ts
    - olmcp.client/src/core/routes/PageLink.tsx
    - olmcp.client/src/core/routes/pageFiles.ts
    - olmcp.client/e2e/loadError.spec.ts
  modified:
    - olmcp.client/src/core/routes/router.tsx
    - olmcp.client/src/core/routes/pageList.ts
    - olmcp.client/src/hooks/useArrival.ts
    - olmcp.client/src/layouts/PublicLayout.tsx
    - olmcp.client/src/modules/public/pages/NotFoundPage.tsx
    - olmcp.client/e2e/support/watch.ts
key-decisions:
  - "A page file loads through the route's loader, because after a failed lazy part React Router 8.5.4 draws only the root"
  - "When the one more try fails, the page is opened fresh at once, with no second press (reading of D-307)"
  - "Focus reads the load error's heading and the polite line reads the second sentence, so nothing is said twice"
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
    description: "The load error in Firefox and Safari, and with a real screen reader"
    verification: []
    human_judgment: true
    rationale: "Only Chromium runs on this PC, and no screen reader was used"
duration: 33min
completed: 2026-12-29
---

# Phase 3 Plan 34: Load error and early page loading Summary (partial, halted)

**A page that cannot load now says so and offers "Try again", and every link in the app loads its page early. The query settings and early loading of data wait for the package.**

## Performance

- **Duration:** about 33 min
- **Completed:** 2026-12-29T07:58:00-06:00
- **Tasks:** Task 1 done. Task 2 done except the query client part.
- **Files changed:** 18

## Accomplishments

- Every page route, "page not found" included, has the load error. The header stays and works. The tab keeps the page's own name. No detail of the fault is shown.
- "Try again" is busy until the answer and tries once. When that fails too, the same address is opened fresh from the server.
- `PageLink` replaces the router's link in the parish name and in the button and two links of "page not found". In app code, a search finds the router's own link in `PageLink.tsx` only. Some test files still use it as a stand-in.
- The type of `to` refuses a scheme, `//host` and relative addresses.
- First-load JavaScript of the public pages is **102.6 KB** of 150 (before: 101.6).
- No package was added.

## Task Commits

1. **Task 1** - `e77834f` (test), `1d32632` (feat)
2. **Task 2, without the query client** - `8a5918d` (test), `69f2bc4` (feat)
3. **More tests** - `3e5c328` (built app), `f10d648` (address table), `588d329` (address with a `#` part)

## Waiting for the owner

`@tanstack/react-query` is not installed (B-42). Nothing was written in its place. A later run does this, after the owner approves an exact version:

1. Install the approved version with `--save-exact`, after the package checks.
2. Create `olmcp.client/src/core/api/queryClient.ts`, exporting `queryClient` with these default query settings (03-RESEARCH.md, "Query settings that D-266 needs"): `retry: false`, `networkMode: 'always'`, `refetchOnWindowFocus: false`, `retryOnMount: false`.
3. Create `queryClient.test.ts`: a failing query runs once; offline it runs and fails instead of pausing; focus does not load it again; mounting after a failure does not load it again.
4. `App.tsx`: put the query client around `RouterProvider`. `App.test.tsx`: check it is there.
5. `PageLink.tsx`: add early loading of data. An optional prop takes the option set of a reading service. After the data saver check in `loadEarly`, call `queryClient.query(options)` and ignore its error. The prop's type must refuse a service that changes data.
6. `PageLink.test.tsx`: with a stand-in reading service, data loads on pointer, focus and touch, not with data saver or 2G, and a failure is silent. A stand-in that changes data is refused (`@ts-expect-error`).
7. Run the three verify commands of Task 2 again, then tick 03-34 and ask `requirements ready-ids` about LOAD-03, LOAD-04 and WEB-06.

The load error covers the page file and faults while drawing. Failed **data** reaches it only when the first page with data sends the query error to it.

## Checks run, on the final code

| Check | Result |
|---|---|
| `npm run test:coverage` | 31 files, 320 passed, 3 expected fail (older tests of the console rule), 0 skipped. Lines 100%, branches 98.59%. No warning |
| `typecheck`, `lint`, `format:check` | exit 0, no warning |
| `npm run build`, `build:report` | exit 0, no warning |
| `npm run e2e` (published app, Chromium desktop and phone) | 132 passed, 0 failed, 0 skipped |
| `node --test "tools/**/*.test.mjs"` with the no-skips reporter | 1611 passed, 0 failed, 0 skipped |
| `node --test tools/gates/lint-rules.check.mjs` | 54 passed, 0 skipped |
| Size, theme, client layout and test report gates | exit 0. 116 tokens, 0 findings |

The browser suite ran on the final app code. The last two commits add client tests only.

Not run: server tests (no server file changed), Firefox and WebKit, Lighthouse, a screen reader, and CI on GitHub (nothing is pushed). Nobody has looked at the message by eye.

## TDD Gate Compliance

| Task | Target test | Before the code | Evidence check | Reading of it |
|---|---|---|---|---|
| 1 | `at 15 seconds a page counts as failed` | 13 failed, 41 passed | `RED_EVIDENCE_OK` | Nothing failed at 15 seconds, the planned check |
| 2 | `focus on it starts the load of its page once, before any click` | 10 failed, 39 passed | `RED_EVIDENCE_OK` | Nothing loaded on focus, the planned check |

Both ran against empty stand-ins, which were not committed. The tests of the three later commits were written after the code and passed on it. So they prove behavior, not test-first order.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The router's `lazy` cannot show a load error**
- **Found during:** Task 1
- **Issue:** React Router 8.5.4 draws only the root for as long as a matched route still has a `lazy` part, and a failed `lazy` keeps it. The header and the message were both gone. A short test with none of our code showed the same.
- **Fix:** `lazyPage` gives each page route a `loader` that loads the file, and one shared component that draws it. `useRevalidator` tries again, as planned. No package change. The research advised against loaders; this one loads page code only, no data.
- **Commit:** `1d32632`

**2. [Rule 1 - Bug] A page file that came at once left the button busy for ever**
- **Found during:** Task 1
- **Issue:** The router takes an error away only after it has drawn the "loading" state. An early-loaded file, or a fault in drawing, answers before that.
- **Fix:** The loader holds the page until the message has drawn "loading". The mark of the last press lives outside the component, because the router can draw it anew.
- **Commit:** `1d32632`

**3. Shape changes against the first test commit**
- `LoadError` takes the page's title as a prop, so the routes use `errorElement`. `lazyPage` returns route parts. The tests changed with it in `1d32632`.

**4. Files beyond the plan's list**
- `openFresh.ts` (the fresh open, which tests replace), `pageFiles.ts` (one table of page files for routes and links), `useArrival.ts` (a load error takes focus also on the first page), `pageList.ts` (the address type), `NotReadyPage.test.tsx`.

**5. The browser test watch has one new call**
- `expectFailedScript(address, times)`. Chromium reports a failed script file also as a dropped request, which the watch had no way to expect. It asks for an exact number of answers, console lines and dropped requests for one address. `expectBadStatus` behaves as before.

**Total:** 2 auto-fixed, plus the changes above. No change of scope beyond the parts left for the package.

## Issues Encountered

- A stray `python -` line in one of my commands hung for a few minutes. I stopped that one process by its id.
- A browser writes its own console line when a file fails to load, also for an early load. The app writes nothing.

## Open for the owner

**1. "Try again" with no connection at all.** As D-307 says, the second failure opens the page fresh from the server. With no connection, the visitor then sees the browser's own "no internet" page, without our header.
- B (recommended): when the browser says it is offline, show our message again instead. The visitor keeps the header and the button.
- A: keep it as built.

**2. When the fresh open happens.** D-307 reads "tries once more. When that fails too, it opens the page fresh". Built: the fresh open follows the failed try by itself.
- A (recommended): keep it. One press does both.
- B: show the message again, and open fresh on the next press.

**B-46 now applies to a built button.** While "Try again" is busy, a screen reader is told and nothing changes to the eye. The busy look of `Button` was not changed.

## Notes for later plans

- **Plan 18:** build menu links with `PageLink`. An address is a `PageAddress`, and `pageList` entries already have that type.
- **Plan 20:** load the admin layout and pages with `lazyPage`, **not** the router's `lazy` as 03-RESEARCH.md shows, or a failed file leaves a blank page. Add their files to `pageFiles.ts`. The load error in the white admin panel, at 34 px, is not built: there is no admin layout yet.
- **Plan 26:** the skeleton 200 ms after "Try again" or a link is not built (B-47). During a try, `useRevalidator().state` is "loading" and the message stays.
- **A phase with data:** the mark of a press is dropped once a page is drawn. A page that draws and then fails on its data would count each failure as the first.

## Browsers not checked

The browser tests of the load error were run in Chromium only. The weekly run on GitHub adds Firefox and WebKit. There the new tests may fail: those browsers may keep a failed page file and word their console lines differently. In such a browser "Try again" fails once more and the fresh open loads the page.

## Requirements

LOAD-03 and LOAD-04 stay open: early loading of data is not built. WEB-06 was not marked, as the plan is not complete. `REQUIREMENTS.md` was not changed.

## Known Stubs

None added.

## Threat Flags

None. The load error shows fixed words only (T-03-33), with tests.

## User Setup Required

None.

---
*Phase: 03-design-system-shells-and-early-deploy*
*Halted: 2026-12-29, for the package of B-42*

## Self-Check: PASSED

The six new source files exist, the seven commits are in the branch history, and no query client file was made.

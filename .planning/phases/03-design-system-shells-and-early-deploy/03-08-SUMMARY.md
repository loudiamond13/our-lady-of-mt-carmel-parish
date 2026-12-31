---
phase: 03-design-system-shells-and-early-deploy
plan: "08"
created: "2026-12-27T21:35:30-06:00"
updated: "2026-12-29T08:19:30-06:00"
status: complete
subsystem: ui
tags: [tailwind, design-tokens, fonts, gates, licenses, lucide, tanstack-query]
requires:
  - phase: 03-design-system-shells-and-early-deploy
    provides: font license exceptions (03-02), client layout and lint rules (03-03)
provides:
  - All tokens of the UI contract in olmcp.client/src/index.css
  - Both Red Hat fonts served by the app, with their license texts in the notices file
  - Gate tools/gates/theme-tokens.mjs, run by the web job
  - lucide-react 1.90.0 and @tanstack/react-query 5.108.7, installed and not yet imported
affects: [03-10, 03-11, 03-12, 03-15, 03-18, 03-20, 03-22, 03-26, 03-30, 03-34]
# Measured from plan_head_before to plan_head_after. Plans run between the halt and the finish are inside.
commits: 115
plan_head_before: edd197deb6fa8178ee4c6528abb5f93c8a343d96
plan_head_after: b3574a7f9da3a71d838ca15ba6286981e21ff670
actuals:
  tokens: 7245
  tasks: 3
  commits: 7
tech-stack:
  added:
    - "@fontsource-variable/red-hat-display 5.3.1"
    - "@fontsource-variable/red-hat-text 5.3.1"
    - "lucide-react 1.90.0"
    - "@tanstack/react-query 5.108.7 (with @tanstack/query-core 5.108.7)"
  patterns:
    - "Tokens live in @theme static, and the same list is held by theme-tokens.mjs"
    - "A surface sets the focus ring color with surface-light or surface-navy"
key-files:
  created:
    - tools/gates/theme-tokens.mjs
    - tools/gates/theme-tokens.test.mjs
  modified:
    - olmcp.client/src/index.css
    - olmcp.client/src/modules/public/pages/NotFoundPage.tsx
    - olmcp.client/package.json
    - olmcp.client/package-lock.json
    - olmcp.client/e2e/home.spec.ts
    - olmcp.client/e2e/support/screens.ts
    - tools/gates/notices.mjs
    - tools/gates/notices.test.mjs
    - tools/gates/workflow-content.test.mjs
    - .github/workflows/ci.yml
key-decisions:
  - "lucide-react 1.90.0 and @tanstack/react-query 5.108.7 are installed (D-323, D-322)"
  - "New TanStack reports of 2026-12-29 cannot touch the app as planned: the query client must not pause when offline and must not retry, and no mutation uses a scope"
  - "The stylesheet check also refuses unlisted fonts, sizes, radii, shadows, ranges and animations, not only colors"
  - "The page text color is the contract's text-body; headings set ink themselves"
requirements-completed: []
coverage:
  - id: D1
    description: "Both fonts are served by the app and named with their license text in the notices file"
    requirement: WEB-08
    verification:
      - kind: unit
        ref: "tools/gates/notices.test.mjs#both fonts are named with the whole text of their license, though the client list leaves them out"
        status: pass
      - kind: other
        ref: "node tools/gates/notices.mjs on a fresh publish and report build: 50 packages, 0 findings, both font headings present"
        status: pass
    human_judgment: false
  - id: D2
    description: "Colors, fonts, text sizes, radii, shadows and screen ranges are tokens with the contract's values"
    requirement: WEB-04
    verification:
      - kind: other
        ref: "node tools/gates/theme-tokens.mjs OLMCP.Server/wwwroot: 116 tokens, 0 findings"
        status: pass
    human_judgment: false
  - id: D3
    description: "A wrong or default color in the built stylesheet stops a merge"
    requirement: WEB-04
    verification:
      - kind: unit
        ref: "tools/gates/theme-tokens.test.mjs"
        status: pass
    human_judgment: false
  - id: D4
    description: "Focus ring per surface, page base rules, low-screen range and skeleton fade look right"
    verification: []
    human_judgment: true
    rationale: "Plans 03-10 and 03-28 test them in a browser."
  - id: D5
    description: "lucide-react and TanStack Query installed at the D-260 versions, with only query-core coming along"
    requirement: WEB-06
    verification:
      - kind: other
        ref: "npm ci, npm ls, npm audit, licenses.mjs (both ways) and package-age.mjs: 0 failed, 0 vulnerabilities"
        status: pass
      - kind: unit
        ref: "tools/gates/lint-rules.check.mjs (icons come from lucide-react only, each by its name)"
        status: pass
    human_judgment: false
duration: 27min
completed: 2026-12-29
---

# Phase 3 Plan 08: Design tokens, own fonts, the approved packages and a stylesheet check Summary

**The design's colors, sizes and fonts are now tokens, both fonts ship from the app with their licenses, a CI check guards the built stylesheet, and lucide-react and TanStack Query are installed at the approved versions.**

## Performance

- **Duration:** 27 min in two runs (16 and 11)
- **Started:** 2026-12-27T21:20:27-06:00
- **Completed:** 2026-12-29T08:19:30-06:00
- **Tasks:** 3
- **Files modified:** 12

## Accomplishments

- 45 colors, 2 font stacks, the text sizes with line height and letter spacing, radii, shadows, two width ranges, one low-screen range and the skeleton fade are named tokens. Tailwind's own values are gone.
- Both fonts are four separate `.woff2` files from our own address, with no `data:` address.
- The notices file holds both font licenses. The two headings are `@fontsource-variable/red-hat-display 5.3.1` and `@fontsource-variable/red-hat-text 5.3.1`, each followed by the SIL Open Font License 1.1.
- `lucide-react` 1.90.0 (ISC) and `@tanstack/react-query` 5.108.7 (MIT) are in, with exact versions. The lock file gained those two and `@tanstack/query-core` 5.108.7, and no other line changed. Each of the three ships its license file.
- Public first-load JavaScript: **102.6 KB** of 150 (of 1000 bytes). The install did not change it, because no file imports the new packages yet.

## Task Commits

1. **Task 1 (fonts and notices)** - `a01a843` (test), `379d5fc` (build)
2. **Task 2 (tokens)** - `65f2725` (feat)
3. **Task 3 (stylesheet check)** - `b03107f` (test), `defde2f` (feat)
4. **A browser test waits for the fonts** - `68ec179` (fix)
5. **Task 1 (the two other packages)** - `b3574a7` (build)

## The check of the packages on 2026-12-29

**Looked at:** npm's advisory service and GitHub's advisory database (no advisory for any of the three), the npm registry (none deprecated, no install script, licenses ISC and MIT, 18 and 21 days old), the change logs, and the issues opened since 2026-12-27 in both repositories. Discussions and older open reports were not gone through.

**Lucide:** nothing new about faults. There is one new icon request (5506). Reports 5493 and 5494 were accepted before (D-323).

**TanStack Query:** version 5.109.0 changes nothing in the two packages used here. Six reports are new. None is a security notice.

| Report | What it says | Why it cannot touch this app |
|---|---|---|
| [12950](https://github.com/TanStack/query/issues/12950) | A reload that pauses offline can stay stuck and run later | Plan 03-34 sets `networkMode: 'always'` and `retry: false`, so no query pauses. The report's steps were run on 5.108.7: with the defaults it happens, with those settings it does not |
| [12949](https://github.com/TanStack/query/issues/12949) | Emptying the store can leave a queued save waiting for ever | Only saves with a `scope`. The app has no saves yet, and none is planned with a `scope` |
| [12948](https://github.com/TanStack/query/issues/12948) | Changing a save's `scope` while it runs blocks the next ones | Same |
| [12951](https://github.com/TanStack/query/issues/12951) | A paused save does not go on while offline | Needs saves that retry. They do not retry by default |
| [12952](https://github.com/TanStack/query/issues/12952) | A save started after its screen closed stays in memory | The app has no saves yet |
| [12953](https://github.com/TanStack/query/issues/12953) | A rule of TanStack's lint plugin misses a case | The plugin is not installed |

Report [12929](https://github.com/TanStack/query/issues/12929), known before, is now closed: the maintainers call it intended. D-322 keeps it away.

The plan's text says to stop when anything new shows. The orchestrator narrowed that for this run: stop for a security notice or for what can touch the app.

## Checks run

| Check | Result |
|---|---|
| `npm ci` from the new lock file, `npm audit` | exit 0, 0 vulnerabilities |
| Licenses (lock file and installed), package age | 258 npm packages 0 failed; 369 packages 0 failed for age |
| Script tests, as CI runs them | 1611 passed, 0 failed, 0 skipped |
| Icon import lint rule (`lint-rules.check.mjs`) | 54 passed |
| Typecheck, lint, format | clean |
| Client tests with coverage | 320 passed, 3 expected fail; lines 100%, branches 98.59% |
| Client build and report build | no warnings |
| Size, theme (116 tokens) and client layout checks | exit 0 |
| Notices on a fresh publish | 50 packages, 0 findings |
| Browser suite (`npm run e2e`, Chromium) | 132 passed |

Not run: the server tests (no server file changed), Firefox and WebKit, Lighthouse, and CI on GitHub (nothing is pushed). The notices file does not name the two new packages yet, because nothing imports them. Plans that import them run the notices check again.

**Four planted stylesheets fail, each for its own reason:** a default color name, a missing token, another value, and another site. No app stylesheet or two of them ends with 2. A real build with the color clearing removed also failed, naming `--color-red-500` and `--color-slate-100`.

**Test first:** both new test sets were run and failed before the code. `check tdd-red-evidence` answered `RED_EVIDENCE_OK` for the notices test and for the stylesheet test (run against an empty stand-in that was not committed). The install adds no behavior, so it has no new test.

## Names for later plans

- Colors use the contract's names. White is `surface`. The body text color class is `text-text-body`.
- Sizes: `text-hero`, `text-title`, `text-admin-title`, `text-panel-title`, `text-welcome`, `text-page`, `text-base`, `text-control` (15 px), `text-small`, `text-tab` and `text-strip` (13 px), `text-brand`. Phone and tablet forms end in `-phone` and `-tablet`.
- Radii: `rounded-control` (10), `rounded-control-large` (12), `rounded-panel`, `rounded-sheet`, `rounded-label`, `rounded-tab`, `rounded-line` (6), `rounded-arch`.
- `surface-navy` and `surface-light` set the focus ring color. `surface-admin` keeps the 2 px offset in the admin portal.
- `low:` is a screen under 500 px high. `pb-menu-room` is the room for the bottom menu. `animate-skeleton` is the only animation.
- A new token goes in `index.css` and in `theme-tokens.mjs`, or the check fails.
- Icons: `import { Menu } from 'lucide-react'`, one name each. The first plan whose tests import `lucide-react` adds it to `optimizeDeps.include` in `vite.config.ts`.
- TanStack Query: plan 03-34 adds `@tanstack/react-query` to the same list with its first test that imports it. It keeps `networkMode: 'always'` and `retry: false`, and follows D-322.

## Decisions Made

- The owner approved both versions: D-322 and D-323.
- The six new reports were judged not to reach the app (table above).

## Deviations from Plan

**1. [Designed stop, since resolved] The two packages waited for the owner.** They went in on 2026-12-29 with D-322 and D-323.

**2. [Rule 1 - Bug] The not-found button kept its rounded corners**
- **Found during:** Task 2
- **Issue:** clearing Tailwind's radii removes `rounded-lg`, which that page used.
- **Fix:** it now uses `rounded-control`.
- **Files modified:** `olmcp.client/src/modules/public/pages/NotFoundPage.tsx`
- **Committed in:** `65f2725`

**3. [Rule 2] The check is wider than asked.** It refuses any unlisted name in every group that `index.css` clears, not only colors.

**Also:** `vite.config.ts` did not change, because no test imports a new package yet. `package-exceptions.json` did not change, because plan 03-02 had added both fonts and the other packages need no exception. `requirements-completed` is empty: WEB-04, WEB-06 and WEB-08 are shared with later plans.

## Open questions for the owner

**1. Should a check hold the D-322 rule?** Today nothing checks it, and nothing checks D-321 (the router) either. Only the icon rule of WEB-06 is a lint rule. The lint tool can refuse the saving packages and `resetQueries`. It cannot refuse `initialData` or `select`, which needs a small check of our own.

- **A (recommended):** a later small change adds all four: lint for reset and saving, and a source check for `initialData` and `select`. A slip would otherwise be seen only by a reviewer.
- **B:** lint only, for reset and saving. Review covers the other two.
- **C:** no check. The ruling and review are enough.

**2. Should D-322's list grow while the new reports are open?**

- **A (recommended):** yes: no `scope` on saves, and no save started after its screen closed. Nothing planned needs either.
- **B:** no. Look at the reports again when the first form is built.

## Issues Encountered

- **The body color.** The plan says "the body color" without a token name. `text-body` was used, as the contract names it "Body text on light".
- **A radius given as a range.** The contract gives public feature panels "20 to 24". No Phase 3 part uses one, so no token was made. The screen that needs it must ask.
- **Safe area.** `pb-menu-room` adds the device's safe area, which stays 0 until the page's viewport tag has `viewport-fit=cover`. Plan 03-22 should look at this.

## User Setup Required

None.

## Next Phase Readiness

- Tokens, fonts and both packages are ready. Plan 03-34 can be finished.
- No blocker from this plan.

## Self-Check: PASSED

The created files exist, and the seven commits are in the branch history.

---
*Phase: 03-design-system-shells-and-early-deploy*
*Completed: 2026-12-29*

---
phase: 03-design-system-shells-and-early-deploy
plan: "08"
created: "2026-12-27T21:35:30-06:00"
updated: "2026-12-27T21:35:30-06:00"
status: halted
subsystem: ui
tags: [tailwind, design-tokens, fonts, gates, licenses]
requires:
  - phase: 03-design-system-shells-and-early-deploy
    provides: font license exceptions (03-02), client layout and lint rules (03-03)
provides:
  - All tokens of the UI contract in olmcp.client/src/index.css
  - Both Red Hat fonts served by the app, with their license texts in the notices file
  - Gate tools/gates/theme-tokens.mjs, run by the web job
affects: [03-10, 03-11, 03-12, 03-15, 03-18, 03-20, 03-22, 03-34]
actuals:
  tokens: 6589
  tasks: 3
  commits: 5
commits: 5
plan_head_before: edd197deb6fa8178ee4c6528abb5f93c8a343d96
plan_head_after: defde2fc8935ba56100780e512ec055645f3fead
tech-stack:
  added: ["@fontsource-variable/red-hat-display 5.3.1", "@fontsource-variable/red-hat-text 5.3.1"]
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
    - tools/gates/notices.mjs
    - tools/gates/notices.test.mjs
    - tools/gates/workflow-content.test.mjs
    - .github/workflows/ci.yml
key-decisions:
  - "lucide-react 1.90.0 and @tanstack/react-query 5.108.7 are not installed: new findings, so the owner is asked first"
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
    rationale: "No part uses them yet. Plans 03-10 and 03-28 test them in a browser."
  - id: D5
    description: "lucide-react and TanStack Query installed at the D-260 versions (WEB-06)"
    requirement: WEB-06
    verification: []
    human_judgment: true
    rationale: "Not done. It waits for the owner's answer."
duration: 16min
completed: 2026-12-27
---

# Phase 3 Plan 08: Design tokens, own fonts and a stylesheet check Summary

**The design's colors, sizes and fonts are now tokens, both fonts ship from the app with their licenses, and a CI check guards the built stylesheet. Two of the four packages wait for the owner.**

## What is left

- `lucide-react` 1.90.0 is **not installed**.
- `@tanstack/react-query` 5.108.7, and with it `@tanstack/query-core` 5.108.7, is **not installed**.
- When they go in, add the ones that tests import to `optimizeDeps.include` in `vite.config.ts`.
- WEB-06 stays open. Plans that draw icons (03-18, 03-20, 03-22) need `lucide-react`. Plan 03-34 needs TanStack Query, and 03-18 depends on 03-34.
- Plans 03-10, 03-11, 03-12 and 03-15 use only the tokens and fonts, which are done. They name this plan in `depends_on`, so the tool may show them as blocked while this summary says `halted`.

## The package question for the owner

The plan says: if anything new shows for a package, do not install it. Since the research and D-260, the following showed.

**What was looked at (2026-12-27):**

- GitHub's advisory database and npm's advisory service for all five names: no advisory.
- The npm registry: none deprecated, no install script, licenses MIT, ISC and OFL-1.1.
- TanStack's two change logs and its issues opened since 2026-12-25.
- Lucide's last 12 releases and its issues opened since 2026-12-25.
- Both Fontsource repositories: open issues since 2026-12-06 and any about Red Hat. Nothing about these fonts, and no newer version.
- Older open reports were not gone through again.

### TanStack Query 5.108.7

- Version [5.108.11](https://github.com/TanStack/query/blob/main/packages/query-core/CHANGELOG.md) came out on 2026-12-27 and fixes faults that 5.108.7 has: an error from the `select` helper can stick ([12881](https://github.com/TanStack/query/pull/12881)) or be missed ([12833](https://github.com/TanStack/query/pull/12833)), a reset can leave unused data in memory ([12900](https://github.com/TanStack/query/pull/12900)), and a fault in saving data in the browser ([12907](https://github.com/TanStack/query/pull/12907)). 5.108.9 also fixed a type fault for endless lists.
- A new open report ([12929](https://github.com/TanStack/query/issues/12929)): a reset can put old starting data back, for example after sign-out.
- For this app: no code uses any of this today. The reset report would matter from Phase 5, only if a screen used "starting data" (`initialData`).

Options:

1. **Recommended: install 5.108.7 as approved, with a rule that the app uses no `initialData`, no `select`, no query reset and no saving of data in the browser.** Sign-out empties the whole cache instead. None of these is needed now, and this is how D-321 treated the router.
2. Wait for 5.108.11. It may be added from 2027-01-11 (15 days old) after a new check and a new yes. Plan 03-34 and the plans behind it wait.
3. Do without TanStack Query in this phase. This changes the plan of the data layer.

### lucide-react 1.90.0

- A new open report ([5494](https://github.com/lucide-icons/lucide/issues/5494)): building Lucide from its own source fails on Windows, or in a folder named `src`.
- A related new report about Lucide's own contributor tools ([5493](https://github.com/lucide-icons/lucide/issues/5493)).
- Version 1.95.0 fixes a wrong style name for six icons with "3d" in their name ([5376](https://github.com/lucide-icons/lucide/pull/5376)).
- For this app: none of the three reaches it. The app installs the ready-built package, and the design uses no "3d" icon.

Options:

1. **Recommended: install 1.90.0 as approved.** Nothing found touches the app, and it is the version already checked.
2. Wait for 1.95.0. It may be added from 2027-01-06 after a new check and a new yes. The menus wait.
3. Wait for a release that also fixes 5494. There is no date for one.

## Performance

- **Duration:** 16 min
- **Started:** 2026-12-27T21:20:27-06:00
- **Completed:** 2026-12-27T21:35:30-06:00
- **Tasks:** 3 (task 1 only in part)
- **Files modified:** 10

## Accomplishments

- 45 colors, 2 font stacks, the text sizes with line height and letter spacing, radii, shadows, two width ranges, one low-screen range and the skeleton fade are named tokens. Tailwind's own values are gone.
- Both fonts are four separate `.woff2` files from our own address, with no `data:` address.
- The notices file of the present build holds both font licenses. The two headings are `@fontsource-variable/red-hat-display 5.3.1` and `@fontsource-variable/red-hat-text 5.3.1`, each followed by the SIL Open Font License 1.1.
- Public first-load JavaScript: **99,459 bytes** of 150,000. The stylesheet is 3.4 KB packed and is not part of that limit.

## Task Commits

1. **Task 1 (fonts and notices)** - `a01a843` (test), `379d5fc` (build)
2. **Task 2 (tokens)** - `65f2725` (feat)
3. **Task 3 (stylesheet check)** - `b03107f` (test), `defde2f` (feat)

## Checks run

| Check | Result |
|---|---|
| Script tests, as CI runs them | 1466 passed, 0 failed, 0 skipped |
| Typecheck, lint, format | clean |
| Client tests with coverage | 81 passed, 3 expected fail; lines 100%, branches 96.72% |
| Client build and report build | no warnings |
| Browser suite (`npm run e2e`, Chromium) | 44 passed |
| Size, theme, client layout and workflow checks | exit 0 |
| Licenses (both), package age, `npm audit` | 0 failed, 0 vulnerabilities |

Not run: the server tests (no server file changed), Firefox and WebKit, Lighthouse, and CI on GitHub (nothing is pushed).

**Four planted stylesheets fail, each for its own reason:** a default color name, a missing token, another value, and another site. No app stylesheet or two of them ends with 2. A real build with the color clearing removed also failed, naming `--color-red-500` and `--color-slate-100`.

**Test first:** both new test sets were run and failed before the code. `check tdd-red-evidence` answered `RED_EVIDENCE_OK` for the notices test and for the stylesheet test (run against an empty stand-in that was not committed).

## Names for later plans

- Colors use the contract's names. White is `surface`. The body text color class is `text-text-body`.
- Sizes: `text-hero`, `text-title`, `text-admin-title`, `text-panel-title`, `text-welcome`, `text-page`, `text-base`, `text-control` (15 px), `text-small`, `text-tab` and `text-strip` (13 px), `text-brand`. Phone and tablet forms end in `-phone` and `-tablet`.
- Radii: `rounded-control` (10), `rounded-control-large` (12), `rounded-panel`, `rounded-sheet`, `rounded-label`, `rounded-tab`, `rounded-line` (6), `rounded-arch`.
- `surface-navy` and `surface-light` set the focus ring color. `surface-admin` keeps the 2 px offset in the admin portal.
- `low:` is a screen under 500 px high. `pb-menu-room` is the room for the bottom menu. `animate-skeleton` is the only animation.
- A new token goes in `index.css` and in `theme-tokens.mjs`, or the check fails.

## Deviations from Plan

**1. [Designed stop] Two packages not installed.** See above.

**2. [Rule 1 - Bug] The not-found button kept its rounded corners**
- **Found during:** Task 2
- **Issue:** clearing Tailwind's radii removes `rounded-lg`, which that page used.
- **Fix:** it now uses `rounded-control`.
- **Files modified:** `olmcp.client/src/modules/public/pages/NotFoundPage.tsx`
- **Committed in:** `65f2725`

**3. [Rule 2] The check is wider than asked.** It refuses any unlisted name in every group that `index.css` clears, not only colors.

**Also:** `vite.config.ts` did not change, because no new package is imported by a test. `package-exceptions.json` did not change, because plan 03-02 had added both fonts. `requirements-completed` is empty: WEB-04 and WEB-08 are shared with later plans, and WEB-06 is not done.

## Issues Encountered

- **The body color.** The plan says "the body color" without a token name. `text-body` was used, as the contract names it "Body text on light".
- **A radius given as a range.** The contract gives public feature panels "20 to 24". No Phase 3 part uses one, so no token was made. The screen that needs it must ask.
- **Safe area.** `pb-menu-room` adds the device's safe area, which stays 0 until the page's viewport tag has `viewport-fit=cover`. Plan 03-22 should look at this.

## User Setup Required

None.

## Next Phase Readiness

- Tokens and fonts are ready for every later part.
- Blocker: the two package answers above.

## Self-Check: PASSED

The created files exist, and the five commits are in the branch history.

---
*Phase: 03-design-system-shells-and-early-deploy*
*Completed (halted on two packages): 2026-12-27*

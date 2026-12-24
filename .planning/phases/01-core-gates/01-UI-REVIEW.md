---
created: 2026-12-24T00:30:11-06:00
updated: 2026-12-24T00:46:16-06:00
---

# Phase 1: UI Review

**Audited:** 2026-12-24, committed state at 0cab1af
**Baseline:** design spec and design screens, rulings in PROJECT.md (no UI-SPEC.md for this phase)
**Screenshots:** not captured. This is a code-only audit and no server was started.
**Interaction captures:** off. The page has no interactive parts.

Scope: one placeholder page with a heading, a tab icon and a page title. The designed screens, theme, fonts and shells belong to Phase 3 and later, and are not counted as missing.

## Pillar Scores

| Pillar | Score | Key finding |
|--------|-------|-------------|
| 1. Copywriting | 3/4 | The heading and title leave out "Parish" (UI-01) |
| 2. Visuals | Not applicable yet | No designed layout in this phase |
| 3. Color | Not applicable yet | No theme colors in this phase |
| 4. Typography | Not applicable yet | No design fonts or sizes in this phase |
| 5. Spacing | Not applicable yet | No layout in this phase |
| 6. Experience Design | 4/4 | Basics are correct. Two small test gaps (UI-02, UI-03) |

**Overall: 7/8 on the two pillars that apply.**

No blockers. 1 warning and 2 minor test gaps.

## Priority Fixes

1. **UI-01:** decide whether the heading and title gain "Parish" now.
2. **UI-02:** add a test that checks the page title.
3. **UI-03:** add a 768 px width check, or leave it for the Phase 3 layouts.

## Detailed Findings

### UI-01 (warning): "Parish" is missing from the name

- **Where:** `olmcp.client/src/App.tsx:5` and `olmcp.client/index.html:7`.
- **What:** both read `Our Lady of Mt. Carmel`. D-21 says the name is "Our Lady of Mt. Carmel", with "Parish" where the design has it. The design has "Parish" in the main home heading (spec sections 4.2 and 5.2) and in the home page titles of the screens.
- **How confirmed:** read the two files, D-21, the design spec and the unpacked design screens. Plan 01-09 asked for the short form, so the code follows its plan.
- **Smallest fix:** add " Parish" in both places. Update `App.test.tsx:24` and `e2e/home.spec.ts:14`. This changes wording, so it needs the owner's yes.

### UI-02 (minor): no test checks the title text

- **Where:** `olmcp.client/e2e/home.spec.ts`. No test reads the title.
- **What:** the axe run fails on an empty title, but any other wrong title passes.
- **How confirmed:** searched the three test files.
- **Smallest fix:** one `toHaveTitle` check in the first e2e test.

### UI-03 (minor): no width check at 768 px

- **Where:** `olmcp.client/playwright.config.ts:27-31` and `e2e/home.spec.ts:60`.
- **What:** tests cover 1280, 390 and 320 px. None covers the tablet width. The risk today is very low, because the page holds one short line of text.
- **How confirmed:** read the config and the tests.
- **Smallest fix:** none needed before Phase 3 adds the tablet layout.

## What Passes

- **Language:** `lang="en"` (`index.html:2`), in line with D-06.
- **Headings:** one level 1 heading inside `main` (`App.tsx:3-7`). Tests check this.
- **Contrast:** the client sets no text or background color (`index.css:1` only loads Tailwind). The text uses the browser defaults, so it passes WCAG AA.
- **Reflow:** the e2e tests check for no sideways scroll at 1280, 390 and 320 px.
- **WCAG 2.2 AA:** no failure found in the code. There are no controls, so keyboard, focus and target size rules do not apply yet. A manual screen reader check was not done.
- **Additions:** the page adds nothing that the design does not have.
- **Tab icon:** approved in D-62 (`index.html:5`, `public/favicon.svg`). All shapes sit inside the circle. A test checks that it is served.

## Notes for Phase 3, not scored

- Tailwind's base styles remove the browser's heading size and weight. The heading therefore shows as plain body text against the top left corner. This is fine for a placeholder.
- The tab icon is a solid single peak. The design's logo mark is an outlined circle with a two-peak ridge. D-62 keeps the icon until the parish has its own.

## Outcomes

- **UI-01:** waits for the owner (B-29).
- **UI-02:** fixed in cb012bd. A browser test reads the title.
- **UI-03:** fixed in cb012bd. The page is also checked at 768 px.

## Files Audited

`olmcp.client/index.html`, `src/App.tsx`, `src/App.test.tsx`, `src/main.tsx`, `src/main.test.tsx`, `src/index.css`, `public/favicon.svg`, `e2e/home.spec.ts`, `vite.config.ts`, `playwright.config.ts` (projects only), Plan 01-09 (key lines), PROJECT.md (related rulings), ROADMAP.md, the design spec and design screens (searched).

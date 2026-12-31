# Phase 3: proof for the merge

*Created: 2026-12-30T18:24:32-06:00 · Updated: 2026-12-30T18:32:27-06:00*

The steps are in `03-MERGE-STEPS.md`. The merge itself is the owner's act and has not happened yet.

## What the reviews found

| Review | Findings | Fixed | No change needed, or accepted by the owner | Put off | Open |
|---|---|---|---|---|---|
| Code, first look | 29 | 25 | 2 | 2 | 0 |
| Code, second look | 8 | 7 | 1 (D-382) | 0 | 0 |
| Code, third look | 13 | 13 | 0 | 0 | 0 |
| Code, fourth look | 0 | 0 | 0 | 0 | 0 |
| Security, 107 threats | 107 | 91 closed | 2 | 14 wait for the host | 0 |

- Put off: IN-02 (kept with B-82) and IN-04 (until the first plan that reads data).
- The security rows that wait for Phase 6: T-03-04, T-03-11, T-03-34, T-03-57, T-03-62, T-03-63, T-03-64, T-03-65, T-03-66, T-03-67, T-03-68, T-03-69, T-03-SC (two rows, plans 06-01 and 06-02).
- Early checks on GitHub: `03-EARLY-CHECKS.md`. All problems there were fixed or accepted by the owner (D-336).

## Changes after the reviews

The code review covered `6e2f5f5` and the security review `5cc2d80`. The older one counts. Everything below was read again by the session for both reviews. **LAST, the reviewed commit, is `cc5199a7ae00206fd4e1cc6dcc7042fcfa15a11f`.**

| Files | Why they changed | Both reviews | Outcome |
|---|---|---|---|
| `router.tsx`, `LoadError.tsx`, `MessageAlone.tsx` and their tests | A layout that breaks shows the approved message (D-384) | No finding | Kept |
| `index.css`, `menuMovement.ts`, `AdminPhoneHeader.test.tsx` | A menu that opens again keeps its links in reach of Tab (S3-12). 128 px free above the bottom menu (D-394) | No finding | Kept |
| `theme-tokens.mjs` and its test | Colors and screen widths outside the design are refused (D-386) | No finding | Kept |
| `repo-settings.mjs` and its test | A host login in a wrong place is reported (D-388) | No finding | Kept |
| `.gitignore`, `project-settings.test.mjs` | Login files of a host are ignored (D-387) | No finding | Kept |
| `package-lock.json`, `package-exceptions.json`, `package-age.test.mjs` | `ws` 8.23.4 (D-395) | No finding | Kept |
| `queryClient.test.ts`, `PageLink.test.tsx`, `Skeleton.test.tsx`, `NotFoundPage.test.tsx` | No fixed waits (D-385), and a steadier test | No finding | Kept |
| `playwright.config.ts`, all changed files in `e2e/` | The browser tests hold in Firefox and WebKit too, and a failed one says why | No finding. Each exception names one browser and its reason | Kept |

## Checks on GitHub at that commit

| Check | Result |
|---|---|
| `ci` 52862989435, `codeql` 52862989211, `hygiene` 52862989264 | passed |
| `weekly` 52863023712 | passed. Chromium, Firefox and WebKit: 754 tests each, none failed or skipped |

## Answers of the owner

- Push the branch, start the weekly run, and push repairs until the checks pass: yes (2026-12-30, D-396).
- The merge: not asked yet.

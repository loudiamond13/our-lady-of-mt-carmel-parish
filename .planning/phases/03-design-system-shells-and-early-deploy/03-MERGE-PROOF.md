# Phase 3: proof for the merge

*Created: 2026-12-30T18:24:32-06:00 · Updated: 2026-12-30T23:15:03-06:00*

The steps are in `03-MERGE-STEPS.md`. The merge is done.

## What the reviews found

| Review | Findings | Fixed | No change needed, or accepted by the owner | Put off | Open |
|---|---|---|---|---|---|
| Code, first look | 29 | 25 | 2 | 2 | 0 |
| Code, second look | 8 | 7 | 1 (D-382) | 0 | 0 |
| Code, third look | 13 | 13 | 0 | 0 | 0 |
| Code, fourth look | 0 | 0 | 0 | 0 | 0 |
| Design, 6 points | 6 | 4 (D-398) | 1 (D-400) | 1 waits for a real phone (D-399) | 0 |
| Security, 107 threats | 107 | 91 closed | 2 | 14 wait for the host | 0 |

- Put off: IN-02 (kept with B-82) and IN-04 (until the first plan that reads data).
- The security rows that wait for Phase 6: T-03-04, T-03-11, T-03-34, T-03-57, T-03-62, T-03-63, T-03-64, T-03-65, T-03-66, T-03-67, T-03-68, T-03-69, T-03-SC (two rows, plans 06-01 and 06-02).
- Early checks on GitHub: `03-EARLY-CHECKS.md`. All problems there were fixed or accepted by the owner (D-336).

## Changes after the reviews

The code review covered `6e2f5f5` and the security review `5cc2d80`. The older one counts. Everything below was read again by the session for both reviews. **LAST, the reviewed commit, is `f489103d16161e3ab2005b3e0c8ae0b249c58937`.**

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
| `coming-soon.html`, `preview.css`, `PreviewFiles.cs`, `logo.svg` (removed) and `ComingSoonTests.cs` | In high contrast the logo takes the color of the text (D-398) | No finding. The drawing has no script and no style in it, so the page rules did not change. One public file less | Kept |
| `PublicHeader.tsx`, `MoreSheet.tsx`, `AdminFirstLoad.tsx` and their tests | The current page on a tablet, the line of the More sheet, and the loading admin header (D-398) | No finding | Kept |
| `pages.spec.ts` | In Firefox the test left a page while the home page was loading early under its pointer. The pointer now leaves the links first | No finding. The fault was in the test, not in the site | Kept |
| `TestDatabaseRefusalTests.cs` | The reason beside two waits (D-401) | No finding | Kept |

## Checks on GitHub at that commit

| Check | Result |
|---|---|
| `ci` 52888328936, `codeql` 52888328667, `hygiene` 52888328681 | passed |
| `weekly` 52888323359 | passed. Chromium, Firefox and WebKit: 756 tests each, none failed or skipped |

Two weekly runs failed before this one, and both faults were repaired:

- 52881686349, in WebKit: the logo of "Coming soon" turned black in imitated high contrast. It now takes the color of the text of the page.
- 52884947633, in Firefox: `pages.spec.ts` broke off an early load. The table above has the reason.

## Answers of the owner

- Push the branch, start the weekly run, and push repairs until the checks pass: yes (2026-12-30, D-396).
- The five questions of the design review and the final check: answered (2026-12-30, D-397 to D-401).
- The list of findings was shown, and the owner answered "yes, open the merge window once the checks are green" (2026-12-30).
- The boxes: "TICK IT". The merge: "just do it". The session ticked the boxes and clicked Merge in the window, for this one merge only (D-402).

## The merge

- Pull request 25 was merged on 2026-12-30 at commit `23ec7157abebcd16f1d4f170297be446df9a72c0`. All its checks had passed.
- The commit on `main` is `a8e85628ef731207393c74d9d42e8c8a3e421626`.
- `git diff --name-only f489103 a8e8562 -- . ":(exclude).planning"` lists nothing, so the merged code is the reviewed code.
- The checks on `main` passed: `ci` 52897823976, `codeql` 52897823827, `hygiene` 52897823888.

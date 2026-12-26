---
quick_id: 261225-2fr
phase: quick
plan: 261225-2fr
subsystem: infra
tags: [repo-settings, ruleset, notices, esbuild]
created: "2026-12-25T01:52:00-06:00"
updated: "2026-12-25T01:52:00-06:00"
completed: 2026-12-25
status: complete
actuals:
  tokens: 4947
  tasks: 2
  commits: 4
commits: 4
plan_head_before: 9ae143ecf486eb5afde261ffc84adc65cbde471d
plan_head_after: 785c2ccda775ca69cef001d78bf5f69139b6b173
key-files:
  modified:
    - tools/repo-settings/repo-settings.mjs
    - tools/repo-settings/repo-settings.test.mjs
    - tools/gates/notices.mjs
    - tools/gates/notices.test.mjs
requirements-completed: []
---

# Quick task 261225-2fr Summary: rulings D-184 and D-186

**`--update-rule` now refuses a planned rule that drops a protection or changes the target or conditions, and the notices name esbuild with its MIT notice.**

## Task commits

| Task | Step  | Commit    | Title |
| ---- | ----- | --------- | ----- |
| 1    | red   | `1c4e20b` | test(261225-2fr): expect no dropped protection and no other branch |
| 1    | green | `0eb7c22` | feat(261225-2fr): refuse a dropped protection and another branch |
| 2    | red   | `ca9fcac` | test(261225-2fr): expect the notice of esbuild |
| 2    | green | `785c2cc` | feat(261225-2fr): name esbuild in the notices |

Start commit: `9ae143e`. Nothing was pushed.

## What changed

**Task 1 (D-184).** `judgeRule` adds two kinds of refusal:

- a rule type that GitHub has and the planned rule does not,
- any difference in `target` or `conditions`.

Each ends with 1, asks nothing and sends nothing. A rule entry with no text as `type`, on either side, ends with 2. A changed setting inside a protection, such as a merge method, is still only shown.

**Task 2 (D-186).** The notices have a part `esbuild in rolldown 1.3.4`. It is the one block of Rolldown's `THIRD-PARTY-LICENSE` with the line `Copyright (c) 2020 Evan Wallace`. A missing file, no such block or two blocks end with 2. A block without the whole MIT wording ends with 1. The MIT check is now shared with the tools of the fixed list.

## Checks

| Check | Result |
| ----- | ------ |
| Task 1 red | 95 tests, 80 pass, 15 fail |
| Task 1 green | 95 of 95 pass, stderr 0 bytes |
| Task 2 red | 73 tests, 62 pass, 11 fail |
| Task 2 green | 73 of 73 pass, stderr 0 bytes |
| `node tools/gates/licenses.mjs` | exit 0, 250 npm packages, 0 failed, 14 excepted |
| Real notices run, output in the scratch folder | exit 0, `notices: 47 packages, 0 findings`, one part for esbuild |
| All script tests with the skip check, after a busy check | exit 0, `tests 1045, pass 1045, fail 0, skipped 0, todo 0`, stderr 0 bytes |
| `node tools/gates/workflow-rules.mjs` | exit 0 |
| Diff from the start commit | the four files only, no long dash and no local path in added lines |
| Commit hooks | secret scan and private details check passed on all four commits |

## Older tests

**Task 1.** No older test changed. The row "a planned rule with no required checks at all" now also gets the new "drops the protection" message. It still checks its own message, so it stays as it was.

**Task 2.** The notice of esbuild holds the MIT words, so these older tests were made precise:

- "a package is named with its own license file" and "a folder that is named like a license file is read": the MIT words appear exactly once, which is in the esbuild part.
- "a package with no license file gets the standard MIT text and its copyright line", "the file ... of a package is added" (7 cases) and "of the license file of Vite only its own part is shown": the words are looked for in the part of that package.
- "a text shows once ...": the MIT count went from 2 to 3.
- "every finding is reported at once" and "only the number of packages and findings is printed": the package count went up by one.

## Decisions made

None. The plan and the two rulings were followed.

## Deviations from the plan

- No test reads the real installed `THIRD-PARTY-LICENSE`. The CI `web` job runs the script tests before `npm ci` for the client, so such a test would be skipped there and fail the skip check. The plan allows leaving it out. The real run is the proof.
- The red steps were checked by reading the assertion failures. The GSD `check tdd-red-evidence` checker was not run.

No bugs were fixed outside the plan, and nothing was installed.

## Not proven

- Nothing was sent to or read from GitHub. That GitHub answers `target` and `conditions` exactly like the planned file is shown only by the fakes. An extra condition key from GitHub would make `--update-rule` refuse, not pass.
- The real notices run used the published app and client list that were already in `TestResults` (file time 2026-12-24 19:43). They were not built again.
- The CI `package` job and a Linux run were not run.

## Proposals, not built

- `--update-rule` compares the branch lists with their order. This is what the plan asked. With one branch it makes no difference. If a second branch is ever planned, another order from GitHub would be refused. The lists could then be compared without order.
- A changed setting inside a protection can still loosen the rule, for example `required_review_thread_resolution` or `strict_required_status_checks_policy` turned off. D-184 leaves these as shown only. Refusing them would be a new ruling.

## Known stubs

None.

## Self-Check: PASSED

The four files exist, and the four commits are on `gsd/phase-02-extra-gates` on top of `9ae143e`.

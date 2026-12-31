---
phase: 04-roles-data-audit-writer-and-email
plan: "04"
subsystem: infra
tags: [email, html, plain-text, encoding, xunit]
created: "2026-12-31T01:39:30-06:00"
updated: "2026-12-31T01:39:58-06:00"

requires:
  - phase: 03-public-shell
    provides: PageList.Parish, the parish name
provides:
  - EmailLayout, one set of parts written as plain text and as HTML
  - EmailTexts, the draft words of the six emails
  - Twelve sample files that a test compares
affects: [04-07, 04-15, phase-05-sign-in, phase-06-accounts]

actuals:
  tokens: 10211
  tasks: 3
  commits: 5

commits: 5
plan_head_before: b769fd19cd797eb320b6d2b770a806de3aeaf37a
plan_head_after: 70bf13c487eed2d5a13ae09221471efe3d6806dc

tech-stack:
  added: []
  patterns:
    - "Both versions of an email are built from one EmailContent record"
    - "Tracked sample files are compared with the output. New output goes to TestResults/emails on a mismatch"

key-files:
  created:
    - OLMCP.Server/Shared/Email/WrittenEmail.cs
    - OLMCP.Server/Shared/Email/EmailLayout.cs
    - OLMCP.Server/Shared/Email/EmailTexts.cs
    - OLMCP.Server.Tests/Unit/Shared/Email/EmailLayoutTests.cs
    - OLMCP.Server.Tests/Unit/Shared/Email/EmailSampleTests.cs
    - OLMCP.Server.Tests/Unit/Shared/Email/Samples/
  modified:
    - .planning/BACKLOG.md

key-decisions:
  - "The subject of an email is its heading, a fixed text"
  - "Links, times, the role name and the parish contact are inputs of EmailTexts"
  - "A link must be one https:// address with no space or line break"

patterns-established:
  - "Every value in the HTML goes through HtmlEncoder"

requirements-completed: []

coverage:
  - id: D1
    description: "Both versions of an email say the same things in the same order, and no value can become a tag"
    requirement: MAIL-05
    verification:
      - kind: unit
        ref: "OLMCP.Server.Tests/Unit/Shared/Email/EmailLayoutTests.cs"
        status: pass
    human_judgment: false
  - id: D2
    description: "The six emails equal their twelve samples, with fixed subjects and one code or button each"
    requirement: MAIL-05
    verification:
      - kind: unit
        ref: "OLMCP.Server.Tests/Unit/Shared/Email/EmailSampleTests.cs"
        status: pass
    human_judgment: false
  - id: D3
    description: "How the six emails look and read"
    requirement: MAIL-05
    verification: []
    human_judgment: true
    rationale: "D-422: only the owner approves the look and the words (B-145)."

duration: 6min
completed: 2026-12-31
status: complete
---

# Phase 4 Plan 04: The six emails Summary

**The six emails now exist as plain text and as simple HTML, built from one layout, with twelve samples for the owner to read. Nothing in them is approved.**

*Created: 2026-12-31T01:39:30-06:00 · Updated: 2026-12-31T01:39:58-06:00*

## Performance

- **Duration:** about 6 min
- **Started:** 2026-12-31T07:33:46Z
- **Completed:** 2026-12-31T07:39:30Z
- **Tasks:** 3 of 3
- **Files changed:** 18

## Accomplishments

- `EmailLayout.Write` takes one set of parts and returns the subject, the plain text and the HTML.
- A missing code, link or contact is refused, and the error names the missing part.
- `EmailTexts` has one method for each of the six emails.
- The samples are in `OLMCP.Server.Tests/Unit/Shared/Email/Samples/`. B-145 says so.
- The HTML loads nothing from outside: no picture, font file or script.

## Where to look

Open the `.html` files of the samples folder in a browser. The `.txt` files are the plain-text versions. All names, links, codes and the contact in them are made up. The times ("15 minutes" and so on) are the rules of today and are passed in, so B-143 changes no text.

## Test-first record

| Step | Seen failing | `tdd-red-evidence` |
|---|---|---|
| Task 1 | total 38, failed 38. The stand-in wrote an empty email | `RED_EVIDENCE_OK` |
| Task 2 | total 48, failed 48. The stand-in wrote empty emails and there were no samples | `RED_EVIDENCE_OK` |

In both, the named test ran and failed on its assertion for the planned behavior. The records are in `.gsd/tdd-evidence/04-04/`, outside git.

The first red run of Task 2 had 12 tests that passed: a missing sample and an empty email looked equal. The test was fixed so that a missing sample fails, and the run was repeated before the commit.

## Task Commits

1. **Task 1: One layout, two versions**
   - `1677aca` test(04-04): expect both versions of an email to say the same
   - `45ca239` feat(04-04): write an email as plain text and as HTML
2. **Task 2: The words of the six emails**
   - `dc1f11e` test(04-04): expect the six emails of the website
   - `f6ff7ee` feat(04-04): write the six emails and their samples
3. **Task 3: Tell the owner where to look**
   - `70bf13c` docs(04-04): say where the six emails can be seen

## Verification

| Command | Result |
|---|---|
| `server-tests.mjs --filter-class "*EmailLayoutTests" --minimum-expected-tests 10` | exit 0, total 38, passed 38, failed 0, skipped 0 |
| `server-tests.mjs --filter-class "*EmailSampleTests" --filter-class "*EmailLayoutTests" --minimum-expected-tests 20` | exit 0, total 86, passed 86, failed 0, skipped 0 |
| `server-tests.mjs --minimum-expected-tests 500` (with `--fail-skips on` and coverage) | exit 0, total 776, passed 776, failed 0, skipped 0 |
| `tools/gates/coverage.mjs` on that run | exit 0, lines 1372 of 1386 (98.98%), branches 392 of 422 (92.89%) |
| `dotnet format ... --verify-no-changes` for both projects | exit 0 |
| `dotnet build` of the test project | 0 warnings, 0 errors |
| `git grep` for the samples folder in the backlog | exit 0 |
| Commit hook on every commit, samples included | passed |

The whole output of the full run is in `TestResults/04-04-full.log`, outside git. The busy check before it showed nothing. The fault of B-150 did not show: "log file has been disposed" is not in the output.

The invitation and the sign-in code samples were also drawn in a headless browser at 360 and 900 pixels wide. Neither scrolled sideways or asked for anything from outside.

## Decisions Made

These are build choices. The words and the look stay the owner's (B-145).

- The heading is also the subject, so no other words were made up.
- The plain-text version writes the button's words with a colon, then the link on the next line.
- The body sentences state only the facts that the plan lists.
- The card has an 18 px corner and the button 10 px, as the design gives for panels and buttons.
- The column has a width of 600 for classic Outlook and a largest width of 600 for other mail apps.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing] More half-empty emails are refused**
- **Found during:** Tasks 1 and 2
- **Issue:** the plan names a missing contact, code or link. An empty heading, text, note, button label, time or role would also send a half-empty email.
- **Fix:** they are refused too.
- **Committed in:** `45ca239`, `f6ff7ee`

**2. [Rule 2 - Missing] A link with a space or line break is refused**
- **Found during:** Task 1
- **Issue:** such a link would not read the same in both versions.
- **Committed in:** `45ca239`

**3. [Rule 1 - Bug] A test passed against an empty stand-in**
- **Found during:** Task 2
- **Fix:** see the test-first record.
- **Committed in:** `dc1f11e`

---

**Total deviations:** 3 (2 missing pieces, 1 test correction)
**Impact on plan:** all within the plan's files. No package added.

## Added to the backlog

No new number. One wording question was added inside B-145: should the password and confirm emails say that they can be ignored by someone who did not ask?

## Not proven

- How real mail apps (Gmail, Outlook, a phone's mail app) draw the emails. No email was sent.
- The owner has not seen or approved the look or the words.

## Issues Encountered

The build refused an error that named a part of the email as its parameter (CA2208). The errors are now made in one small method. No rule was switched off.

## Known Stubs

None. Nothing sends these emails yet, by design: the queue and the sender come in later plans.

## Threat Flags

None. No endpoint, file access or schema change.

## User Setup Required

None.

## Next Phase Readiness

- The sender (04-15) can take `Subject`, `Text` and `Html` as they are. The header `Auto-Submitted` from the research belongs there.
- The caller passes full `https://` links, times as words, the role name and the parish contact (B-142).
- MAIL-05 is shared with plan 04-15, so it is not marked complete.

---
*Phase: 04-roles-data-audit-writer-and-email*
*Completed: 2026-12-31*

## Self-Check: PASSED

The five code files, the twelve samples and the five commits exist. Test commits come before their feature commits.

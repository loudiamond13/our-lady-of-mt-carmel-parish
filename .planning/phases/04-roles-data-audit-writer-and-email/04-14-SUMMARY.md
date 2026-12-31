---
phase: 04-roles-data-audit-writer-and-email
plan: "14"
subsystem: security
tags: [threat-model, stride, attack, capec, asvs, documentation]

requires:
  - phase: 04-roles-data-audit-writer-and-email
    provides: "Plans 04-01 to 04-13: roles, the audit check, the log cleaner, the email queue and worker, and their tests"
provides:
  - "The draft threat model, .planning/THREAT-MODEL.md, with 50 threats"
  - A link to it in SEC-02, and what to judge in B-146
  - B-157, whether an IT Admin with an authenticator app may still use an emailed code
affects: [phase-05-sign-in, phase-06-users-and-roles]

actuals:
  tokens: 6860
  tasks: 2
  commits: 2

commits: 2
plan_head_before: 510903500f75d09d766b8c74c1c8e77e54e6517d
plan_head_after: 446b94aa1cbf6bfcb3a4beee4f8ae37e03d0182d

tech-stack:
  added: []
  patterns:
    - "A threat row is 'built' only when its whole defense is in the code and it names a test"

key-files:
  created:
    - .planning/THREAT-MODEL.md
  modified:
    - .planning/REQUIREMENTS.md
    - .planning/BACKLOG.md

key-decisions:
  - "The file says 'Open holes: 1', from the records in the repo, and describes nothing"
  - "A row whose defense is only partly in the code is 'planned' and says what is built now"
  - "Whether an IT Admin with an app may still use an emailed code is left to the owner (B-157)"

requirements-completed: []

coverage:
  - id: D1
    description: "A threat model for sign-in, roles, the audit log and email, with each threat's defense, requirement, test and state"
    requirement: SEC-02
    verification:
      - kind: other
        ref: "git grep --no-index -n -E '^Open holes: [0-9]+' -- .planning/THREAT-MODEL.md"
        status: pass
    human_judgment: true
    rationale: "D-425: only the owner approves the threat model."
  - id: D2
    description: "The file is linked from SEC-02 and from B-146"
    requirement: SEC-02
    verification:
      - kind: other
        ref: "git grep -n 'THREAT-MODEL.md' -- .planning/REQUIREMENTS.md and -- .planning/BACKLOG.md"
        status: pass
    human_judgment: false

duration: 8min
completed: 2026-12-31
status: complete
created: "2026-12-31T04:10:06-06:00"
updated: "2026-12-31T04:10:06-06:00"
---

# Phase 4 Plan 14: Threat model Summary

**The draft threat model now lists 50 threats to sign-in, roles, the audit log and email, says which defenses are really built, and waits for your approval.**

## For the owner, in plain words

- **Read `.planning/THREAT-MODEL.md`.** What to judge is in B-146. Nothing in it is approved.
- **It says one hole is open, not zero.** It is the older private finding of Phase 1 that waits for its feature (D-101). You have the details. The repo does not show that a private GitHub advisory exists for it.
- **One new choice: B-157.** Your rulings require an authenticator app from IT Admins. No ruling says that emailed codes then stop working for them.

## Performance

- **Duration:** about 8 minutes
- **Started:** 2026-12-31T04:02:00-06:00 (approximate)
- **Completed:** 2026-12-31T04:10:06-06:00
- **Tasks:** 2 of 2
- **Files changed:** 3, and this summary

## Accomplishments

- One table of 50 threats: 12 built, 31 planned, 1 accepted (D-15) and 6 proposed.
- A second list of 12 risks that stay. None is accepted. Six are whole rows. Six are the rest of a defense that is built or planned, with their backlog numbers.
- Each of the 31 requirements of Phase 5 on sign-in, sessions and forms stands in at least one row.
- The approval line is there and empty. SEC-02 stays unticked. B-146 stays open.

## Task Commits

1. **Task 1: Write the threat model** - `cc6ad88` (docs)
2. **Task 2: Link it, and ask the owner to approve** - `446b94a` (docs)

## Verification

| Command | Result |
|---------|--------|
| `git grep --no-index -n -E "^Open holes: [0-9]+" -- .planning/THREAT-MODEL.md` | exit 0, `.planning/THREAT-MODEL.md:230:Open holes: 1` |
| `git grep -n "THREAT-MODEL.md" -- .planning/REQUIREMENTS.md && git grep -n "THREAT-MODEL.md" -- .planning/BACKLOG.md` | exit 0, line 233 of the requirements and line 37 of the backlog |
| A throwaway check of the table | 50 rows, all 8 columns filled, no Phase 5 requirement missing, 23 test classes and 3 test files named and all found, no en or em dash |
| `server-tests.mjs --minimum-expected-tests 500 --fail-skips on` | exit 0, total 1123, failed 0, succeeded 1123, skipped 0 |
| `node --test` for the three tool test files named in the threat model | exit 0, tests 211, pass 211, fail 0, skipped 0 |
| Commit hook on both commits | passed, no leaks found |

The whole outputs are in `TestResults/04-14-full.log` and `TestResults/04-14-tools.log`, outside git. The busy check before the runs showed no listener on our ports and no test or build process. The plan did not ask for the test runs. They back the "built" rows.

## How the claims were checked

- The log cleaner, the audit check, the bulk guard, the audit writer, the sending pass, the mail settings, the links, the hourly limit, the queue, the role reader, the app start and the security headers were read in the code.
- The test classes named in the table were matched by name against the test project. Their test names were read, not every test body.
- The ATT&CK and CAPEC ids were opened on the MITRE pages and their titles matched. Which id fits which threat is my judgment.

## Decisions Made

- **B-143, B-144 and B-148 are not answered.** They stand under open questions.
- **No risk is called accepted without a ruling.** The only one is emailed codes as a weaker second step (D-15).

## Deviations from Plan

**1. [Rule 1 - Bug] The plan said more than D-15 says**
- The plan text says that D-15 keeps emailed codes "for everyone but IT Admins". D-15 says that the app is required for IT Admins and optional for others. It does not say that IT Admins stop using emailed codes.
- The file says what D-15 says. The question is B-157. Committed in `cc6ad88` and `446b94a`.

**2. "Open holes: 1", not 0**
- The records show one private finding that is neither fixed nor accepted (D-101). Two other private findings are accepted (D-383) and are not counted. The file says this and describes none of them.

**3. More rows than the list of the research**
- Rows were added for what this phase learned, and so that each Phase 5 requirement stands in the table.

**Total deviations:** 3. **Impact on plan:** all truths are met. No code changed. No package was added.

## Issues Encountered

- The text "log file has been disposed" (B-150) is not in the output of this full run.

## Not proven

- The owner has not read or approved the file.
- Nothing was tested against a real attack or on a real host. CI has not run, because nothing was pushed.
- The code review and the security check of the phase have not run. They can change the number of open holes.
- The real mail sender (plan 04-15) is not built and waits for B-139. Its rows say "planned".

## Known Stubs

None. The empty approval line is on purpose (D-425).

## User Setup Required

None.

## Next Phase Readiness

- Phase 5 is not planned before the approval line has a date (D-425, B-146).
- B-157 is needed before Phase 5 is planned.

---
*Phase: 04-roles-data-audit-writer-and-email*
*Completed: 2026-12-31*

## Self-Check: PASSED

The threat model is there, and both task commits are on this branch.

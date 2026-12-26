# Phase 2: Extra gates - Discussion Log

*Created: 2026-12-24T10:30:54-06:00 · Updated: 2026-12-24T10:30:54-06:00*

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md. This log keeps the alternatives considered.

**Date:** 2026-12-24
**Phase:** 02-extra-gates
**Areas discussed:** Merge script, What blocks a merge, How CI runs, Package and weekly run, Tools to approve, More open points

---

## Merge script

### How do Dependabot pull requests, which have no checklist, get through? (question 18)

**Options:** You add a short list / You add the full list / Script asks you instead
**Owner's choice:** The owner adds a short update checklist and ticks it

### What does the script do last, before it merges?

**Options:** Ask you to type the number / Merge right away / Ask, but allow a skip option
**Owner's choice:** It asks the owner to type the pull request number

---

## What blocks a merge

### CodeQL is free only for code under an open source license. The repo has none. What now?

**Options:** Leave CodeQL out / Make the repo open source / Ask GitHub first
**Owner's choice:** Add a license file. CodeQL stays in Phase 2
**Notes:** The owner first asked what a license file is. After a plain explanation, the owner chose to add one

### Which license?

**Options:** MIT / Apache-2.0
**Owner's choice:** MIT

### Which name in the copyright line?

**Options:** GitHub username / Project name / Your real name
**Owner's choice:** GitHub username

### What does the license cover?

**Options:** Code only / Everything in the repo
**Owner's choice:** Code only. A readme note leaves out the parish name, logo, photos and texts

### How does the Lighthouse speed score block? (question 19)

**Options:** Middle of 5 runs / Middle of 3 runs / Speed only warns
**Owner's choice:** Middle of 5 runs must be at least 90

### Which ZAP and CodeQL findings stop a merge?

**Options:** Every finding / Medium and higher / Nothing blocks
**Owner's choice:** Every finding. Harmless ones go on a short list with a reason, after the owner says yes

### Where do scan details go?

**Options:** GitHub Security tab / Public log / Only a count
**Owner's choice:** GitHub Security tab. The public log shows only the count. Planning confirms first that the public cannot see them

---

## How CI runs

### CI shape

**Options:** Keep side by side / One job in order
**Owner's choice:** Keep the jobs side by side. All ten steps run. The wording of CI-02 changes to match

### Draft mode

**Options:** Skip only slow checks / Build and lint only
**Owner's choice:** Skip only slow checks: Playwright, Lighthouse, ZAP, CodeQL and the Windows job. A fast run never counts as a pass for merging

### Docs mode

**Options:** Markdown files only / Markdown and .planning
**Owner's choice:** Markdown files only: every changed file ends in .md. Secret scans and title check always run. A docs run may be merged

---

## Package and weekly run

### Keep deploy packages for

**Options:** 90 days / 30 days / Also keep some for good
**Owner's choice:** 90 days. Keeping the last few longer is decided in the launch phase

### Database script review

**Options:** In the pull request / Before each deploy / Both
**Owner's choice:** In the pull request: CI shows the new part of the script on its run page, and the merge is the approval

### Mutation testing (question 20)

**Options:** Later, in Phase 5 / Now, in Phase 2 / No
**Owner's choice:** Later: decide in Phase 5, only for permissions, dates, sessions and special dates

### Weekly run fails

**Options:** GitHub's email / Email and a public issue
**Owner's choice:** GitHub's own email. No public issue

---

## Tools to approve

### Lighthouse 13.8.0

**Options:** Approve 13.8.0 / Do not approve
**Owner's choice:** Approve
**Notes:** 13.7.0 from the research has a known medium hole

### upload-artifact v7.0.2

**Options:** Approve v7.0.2 / Do not approve
**Owner's choice:** Approve

### ZAP 2.17.1 image

**Options:** Approve, tests only / Do not approve
**Owner's choice:** Approve, tests only
**Notes:** The image also holds GPL programs and Webswing

### CodeQL action v4.39.7

**Options:** Yes, from 29 December / Yes, usable now / Do not approve
**Owner's choice:** Yes, from 29 December
**Notes:** Older versions have a known high hole

### Firefox and WebKit

**Options:** Approve, tests only / Chromium only
**Owner's choice:** Approve, tests only

---

## More open points

### Pull requests from others

**Options:** Turn on, then test / On, even without Dependabot
**Owner's choice:** Only collaborators may open them. Turn on, then test Dependabot
**Notes:** The owner wrote: "do not allow others to create PR"

### A browser test that fails by chance

**Options:** Block, no second try / One second try, with a note
**Owner's choice:** One second try, with a note
**Notes:** The first option was the recommended one

### How old may the checks be

**Options:** At most 7 days / At most 1 day / Any age
**Owner's choice:** At most 7 days

### Start of the weekly run

**Options:** Monday early morning / Saturday early morning / Friday evening
**Owner's choice:** Monday early morning

---

## Claude's Discretion

None.

## Deferred Ideas

- Mutation testing: decide in Phase 5
- Keep the last few packages longer than 90 days: decide in the launch phase

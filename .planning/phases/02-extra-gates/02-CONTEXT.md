# Phase 2: Extra gates - Context

*Created: 2026-12-24T10:30:54-06:00 · Updated: 2026-12-24T12:20:12-06:00*

**Gathered:** 2026-12-24
**Status:** Ready for planning

<domain>
## Phase Boundary

Every remaining check is on before the first phase that needs it, and each green `main` build leaves a package that is ready to deploy. This covers the merge script, the full CI run with its draft and docs modes, size budgets, Lighthouse, CodeQL, ZAP, the weekly run, Dependabot and the deploy package.

No visitor feature, no designed screen, no sign-in and no deploy. The first deploy belongs to Phase 3.

</domain>

<decisions>
## Implementation Decisions

The IDs are the project's own rulings in `.planning/PROJECT.md`. D-117 to D-153 were made by the owner on 2026-12-24. D-138 to D-143 came after the research, and D-144 to D-153 from the planning.

### Merge script
- **D-117:** A Dependabot pull request has no checklist. The owner adds a short one to its text (for example: versions checked, licenses fine, I approve) and ticks it. The script accepts this shorter list for Dependabot pull requests only. It refuses any pull request with no boxes at all.
- **D-118:** When every check is good, the script shows the title, the commit and the check results. It merges only after the owner types the pull request number. There is no option to skip this, and a session must not run it unattended.
- **D-132:** The required checks must have passed at most 7 days ago. Otherwise the script refuses, and the checks are run again.

### Who may open pull requests
- **D-130:** Only collaborators may open pull requests, which today means the owner. GitHub's repo setting is `pull_request_creation_policy: collaborators_only`. Turn it on early in the phase through `tools/repo-settings`, then test that Dependabot can still open one. GitHub's pages do not say. If it cannot, stop and ask the owner. Do not choose a way around it.

### License of the repo
- **D-119:** The code gets the MIT license, so that CodeQL's terms allow its use. The copyright line shows the owner's GitHub username, not a real name. It covers the code only: a readme note leaves out the parish's name, logo, photos and texts. There is no readme yet, so one is made. The owner sees both texts before they are committed. - **Reversibility:** one-way - people keep the rights to copies they took while the license was there.

### What blocks a merge
- **D-120:** Lighthouse runs five times, and the middle performance score must be at least 90. The other limits of TEST-07 stay.
- **D-121:** Every ZAP and CodeQL finding or warning blocks. A harmless one goes on a short list in the repo with a reason, and only after the owner says yes.
- **D-122:** Details of ZAP and CodeQL findings go to GitHub's Security tab. The public log shows only how many there are, and no report is uploaded as a public file (D-45). Before building this, confirm that the public cannot see the alerts, including notes that GitHub puts on a pull request. If they can, stop and ask the owner.
- **D-131:** When a browser test fails, CI tries it once more. If it then passes, the merge is allowed and the run page names the test. Record each case in the backlog.

### How CI runs
- **D-123:** The jobs keep running side by side. All ten steps of CI-02 run, spread over those jobs, and `gate result` needs all of them. The Windows job stays (D-55).
- **D-124:** A draft runs build, lint, all tests with coverage, license checks and secret scans. It skips Playwright, Lighthouse, ZAP, CodeQL and the Windows job. A fast run never counts as a pass for merging. Leaving draft starts the full mode.
- **D-125:** A pull request is docs-only when every changed file ends in `.md`. The secret scans and the title check always run. A docs run may be merged.

### Deploy package
- **D-126:** GitHub keeps each package for 90 days. Keeping some longer stays open as question 24 for the launch phase.
- **D-127:** When a pull request changes the database, CI shows the new part of the script on its run page. The owner reads it there, and the merge is the approval.

### Weekly run
- **D-129:** It starts early on Monday, about 04:00 US Central time. When it fails, GitHub's own email is the only notice. It opens no public issue.
- **D-128 [deferred]:** The check that changes the code on purpose is decided in Phase 5, and only for permissions, dates, sessions and special dates.

### Approved tools
Only these exact versions. Anything else needs the owner's yes first (SUP-04).

| Ruling | Tool | Pin | Limits |
|---|---|---|---|
| D-133 | `lighthouse` 13.8.0 | exact version | Apache-2.0. Not before 2026-12-24 22:02 UTC. Not 13.7.0, which has a known hole. Adds 68 packages. Keep `graceful-fs` at 4.2.11 |
| D-134 | `actions/upload-artifact` v7.0.2 | `cf430e030ddbb5b0abf93d22962f4752f3646cd9` | MIT |
| D-135 | ZAP 2.17.1 image, `ghcr.io/zaproxy/zaproxy` | `sha256:d0fa70b1d435b883ed66ab97f8b50a5406dc75e9fbaeef80a8884293c8f9437c` | Named exception: CI only, never handed out. The image also holds GPL programs and Webswing, a commercial product. Never start Webswing |
| D-136 | `github/codeql-action` v4.39.7 | `536ab0cf61cdc964bbc218ac93b5274e7c297b2c` | Not before 2026-12-29 18:03 UTC, and only once the license file is on GitHub. Named exception for the CodeQL program: CI only |
| D-137 | Firefox and WebKit from Playwright | the approved Playwright version | Named exception (MPL-2.0, and LGPL in parts of WebKit): weekly tests on GitHub's machines only, never handed out |

### After the research
- **D-138:** The public may see the notes that CodeQL puts on a pull request. Findings in `main` and the full alert list stay private. This answers D-122 for CodeQL only. For ZAP, still test with a planted finding, viewed signed out, and ask the owner if anything shows.
- **D-139:** The rule on `main` also requires the CodeQL result. The settings tool gets one tested step that shows the old and the new rule and asks the owner before it changes it. This adds to D-65.
- **D-140:** A small early merge holds the license, the readme, the Dependabot settings and the setting of D-130. The rest follows in a second pull request. The owner approves the texts and each merge.
- **D-141:** For D-136, the license is on GitHub when it is on `main`.
- **D-142:** GitHub turns off the weekly run after 60 days with no activity. Accepted, with a line on the launch checklist in the Phase 12 notes of `ROADMAP.md`.
- **D-143:** The three boxes for a Dependabot pull request read exactly: `Versions checked`, `Licenses are fine`, `I approve`.

### From the planning

- **D-144:** Two short SQL statements are allowed in `tools/gates/apply-migrations.mjs`, and nowhere else: one makes the empty test database, one lists the applied migrations.
- **D-145:** Phase 2 adds the site description "Mass times, parish news, the weekly bulletin and contact details of Our Lady of Mt. Carmel Parish." and a `robots.txt` that allows everything for now. Phase 3 hides the site from search engines until launch (D-36).
- **D-146:** The early pull request of D-140 uses a small separate branch from `main` that holds only the early commits.
- **D-147:** One trial pull request may run Firefox and WebKit once before the first weekly run. It is closed without merging. Adds to D-137.
- **D-148:** An accepted CodeQL finding is also dismissed in GitHub's Security tab, with the ruling number, after the owner's yes. The merge script stays strict. A trial pull request first tests that GitHub's own check then turns green. If it stays red, the owner is asked again.
- **D-149:** The ZAP job may write security findings, and nothing else, while it runs the pull request's code and the ZAP image. The key is not kept on disk and is not passed to ZAP. The rest risk is accepted: bad code might add or change findings.
- **D-150:** Accessibility, best practices and search must reach their limits in every one of the five Lighthouse runs. Only performance uses the middle score.
- **D-151:** In the size limits, 1 KB is 1000 bytes.
- **D-152:** On a Dependabot pull request, the three ticked lines of D-143 must be the first three lines of the text that are not empty, in the fixed order.
- **D-153:** The CodeQL job may write security findings, and nothing else, while it runs the pull request's code (the package restore and the counting script). The limits and the accepted rest risk are those of D-149.

### Carried forward from earlier rulings
- **D-84:** A skipped client or script test must fail CI. Today only skipped server tests do.
- **D-90:** Add a check of the .NET runtime packs that a self-contained publish brings in: license, age and advisories.
- **D-108:** The small missing tests: a CSS file outside `src` is refused, and a client test fails on any console message without setup in each file. Also look at banning `TimeProvider.LocalTimeZone`.
- **D-115:** Early task: make `TheAppDoesNotStartWithoutTheParishTimeZone` steady.
- **D-116:** Early task: fix the private finding of the last Phase 1 check, with a test. Its details are in the owner's private file.
- **D-114 [informational]:** One Phase 1 fix is already on this branch and reaches `main` with it.

### Claude's Discretion
None was given. How to build the above is for planning, inside these rulings.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Rules and scope
- `.planning/PROJECT.md` - all rulings. The newest wins
- `.planning/REQUIREMENTS.md` - CI-02, CI-03, CI-05, CI-09 to CI-12, GATE-02 to GATE-05, TEST-07, SUP-04, SUP-05
- `.planning/ROADMAP.md`, Phase 2 - success criteria and notes
- `OLMCP-PRD.md` - the original quality and performance limits

### Research and earlier work
- `.planning/research/STACK.md`, `.planning/research/PITFALLS.md`, `.planning/research/SUMMARY.md` - tool notes and known traps. Versions there are proposals only
- `.planning/phases/01-core-gates/01-CONTEXT.md` - approved versions and Phase 1 decisions
- `.planning/phases/01-core-gates/01-GITHUB-PROOF.md` - what was proved on GitHub

### Outside terms and pages
- `https://github.com/github/codeql-cli-binaries/blob/main/LICENSE.md` - CodeQL terms behind D-119
- `https://github.com/github/codeql-action/security/advisories/GHSA-r4rr-x8p7-qv2x` - why v4.39.7
- `https://github.blog/changelog/2026-02-13-new-repository-settings-for-configuring-pull-request-access/` - the setting in D-130

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `tools/gates/`: small Node scripts, each with a test beside it. New gates follow this shape
- `tools/repo-settings/`: `settings.json`, `ruleset.json` and a tested tool that applies them. D-130 goes here
- `tools/gates/package-exceptions.json`: the named license exceptions. A test keeps GitHub's list in step (D-94)
- `.github/pull_request_template.md`: the seven boxes that the merge script reads

### Established Patterns
- `.github/workflows/ci.yml` runs `server`, `web` and `published-app` side by side, then `gate result`. About two minutes today
- `.github/workflows/hygiene.yml` runs the secret scans, title check and dependency review
- The rule on `main` needs `gate result` and `hygiene`, an up-to-date branch and a squash merge
- Only GitHub's own actions are allowed, pinned to full commits. So ZAP runs from its pinned image, not from the `zaproxy` action
- `olmcp.client/playwright.config.ts` has one worker, no second try and two Chromium projects

### Integration Points
- The browser tests start the published app against a database that cannot be reached. Step 7 needs the SQL Server container instead

### Traps for planning
- GitHub counts a skipped required job as passed. A draft must never leave a passed `gate result`
- Merge with `gh pr merge --squash --match-head-commit <sha>`, never `--admin`
- By default ZAP reports everything as a warning, with its own exit code for warnings. D-121 needs warnings to fail
- `@lhci/cli` is not allowed, because its licenses do not fit SUP-05
- Run the database script twice in CI to prove that it is safe to repeat
- D-36 tells search engines not to list the site before launch. That can lower the Lighthouse SEO score from Phase 3 on. Raise it with the owner, do not lower the limit
- An open bug report says that downloading a file saved by `upload-artifact` v7 can fail now and then. Scan the package in the job that makes it

</code_context>

<specifics>
## Specific Ideas

- "do not allow others to create PR" (owner)
- Lighthouse has only an almost empty page to measure now

</specifics>

<deferred>
## Deferred Ideas

- The check that changes the code on purpose: Phase 5 (D-128)
- Keeping some deploy packages longer than 90 days: launch phase, question 24 (D-126)

</deferred>

---

*Phase: 02-extra-gates*
*Context gathered: 2026-12-24*

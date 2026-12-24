# Backlog for the owner

*Created: 2026-12-23T01:26:26-06:00 · Updated: 2026-12-24T06:59:40-06:00*

Questions, approvals and manual checks parked while the owner is away. Nothing here is decided. Each answer becomes a dated ruling in `PROJECT.md`.

## Waiting for an answer

### B-23: Merge the Phase 1 pull request

- **What:** https://github.com/loudiamond13/our-lady-of-mt-carmel-parish/pull/1 is green. `gate result` and `hygiene` pass on its last commit. The merge is yours, and no session may do it. The merge script comes in Phase 2, so this one is done on GitHub. Only a squash merge is possible, and the pull request title becomes the commit title.
- **Decided (D-109):** B-24 first, then the merge. B-24 is fixed. Left for you: B-25 and B-34, then the merge itself.
- **After the merge:** a session checks that `ci` and `hygiene` pass on `main`, then marks CI-01, CI-07 and CI-08.
- **Blocks now:** closing Phase 1.

### B-25: Read the package and security records

- **What:** the validation plan of Phase 1 has one check left that only you can do. Read `phases/01-core-gates/01-PACKAGE-RECORD.md` and `01-CWE-REVIEW.md`, and say that they are right. The review was written before the findings of B-24, which are now fixed.
- **Decided (D-109):** before the merge. Still waiting for your word that both are right.
- **Blocks now:** nothing else.

### B-33: Allow GitHub's own no-reply address in the private details check?

- **What:** a merge done on GitHub is recorded with GitHub's own no-reply address. No commit has it today. After the first merge, the check of the whole history would report it each time.
- **A (recommended):** allow that one exact address. Why: it is the same for everyone and says nothing about you.
- **B:** keep the check as it is, and look past that line by hand.
- **Needed before:** the first push after the merge.
- **Blocks now:** nothing.

### B-34: Look over the 18 rules that no test can prove

- **What:** `01-VERIFICATION.md` lists 18 "must not" rules that a person has to judge. The final check thinks 14 are kept. The other 4 cannot be checked after the fact.
- **A (recommended):** read the list together with the two records of B-25, and say which ones look wrong, if any.
- **B:** accept them all without reading.
- **Blocks now:** closing Phase 1.

### B-35: Make the database check ask the database again

- **What:** the change for B-27 made the check weaker. It can now reuse an open connection without asking the server. `/health` could then say ok for a database that has stopped answering. A database that is down or closes its connections is still reported.
- **A (recommended):** ask the database a question every time, stop after a few seconds, and keep the reason in the log. Do it before the merge. Why: a check that can say ok by mistake is not useful.
- **B:** the same fix in Phase 3.
- **C:** go back to the old check, with no reason in the log. It could wait more than two minutes in the same case.
- **Blocks now:** nothing else.

## Answered

- **B-3, who may read the API description:** anyone, in Development only (D-96).
- **B-4, how a package's age counts:** full days, to the second (D-97).
- **B-5, usage reporting of the test tools:** off in the project's own scripts (D-98).
- **B-7 and B-8, gates that are stricter than the plans:** kept (D-99).
- **B-9, shared code in a feature area:** allowed in its own area folder (D-100).
- **B-24, six private findings:** five are fixed before the merge. The sixth waits for its feature and stays private (D-101).
- **B-26, unit test names:** `.test` only (D-102).
- **B-27, why the database check failed:** the log gets the kind of error and its number (D-103).
- **B-28, missing files and wrong methods:** 404 for a missing file. The other is decided in the first feature phase (D-104).
- **B-29, name and icon:** Parish is added, the icon stays (D-105).
- **B-30, three accepted risks:** accepted (D-106).
- **B-31, five requirements that grow later:** ticked with Phase 1 (D-107).
- **B-32, small missing tests:** planned for later phases (D-108).
- **B-20, two checks by hand:** the owner did both on 2026-12-23. F5 works, and `/health` says the database is ok.

- **B-1, open security findings:** seven are fixed, two are accepted (D-80).
- **B-2, host support's answers:** recorded, and the app is built for the cautious case (D-85).
- **B-6, merge commits:** skipped by the title check (D-63).
- **B-12, client lock file:** one exception, only to rewrite that file (D-64).
- **B-13, extra checks in the GitHub settings tool:** kept (D-65).
- **B-14, automation and pull requests:** may not approve them (D-66).
- **B-15, tab icon:** approved (D-62).
- **B-10, private database settings:** both are set, and the instance name is in the private word list.
- **B-11, record of a test database that was never made:** removed without asking (D-68).
- **B-16, test database that the clean-up may not remove:** one skipped test names it (D-69).
- **B-17, what other sites learn from a followed link:** nothing (D-70).
- **B-18, the short titles of error answers:** they stay for now, and the owner approves message wording with the first real form (D-72).
- **B-19, a reference on smaller errors:** only server errors carry one (D-73).
- **B-21, code that server coverage counts:** all but code marked as written by a tool (D-78).
- **B-22, key files of the published app test:** the test stays as it is (D-79). The files are not deleted without a yes.

## Good to know

- The client builds and passes its tests. The owner ran F5 on 2026-12-23 and it works. No test covers it.
- `nuget-license` 4.0.21 is out. Nobody has checked it, and the project stays on 4.0.20 (D-56).

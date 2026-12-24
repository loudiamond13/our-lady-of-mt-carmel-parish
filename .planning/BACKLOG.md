# Backlog for the owner

*Created: 2026-12-23T01:26:26-06:00 · Updated: 2026-12-24T08:09:39-06:00*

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

### B-34: Look over the 18 rules that no test can prove

- **What:** `01-VERIFICATION.md` lists 18 "must not" rules that a person has to judge. The final check thinks 14 are kept. The other 4 cannot be checked after the fact.
- **A (recommended):** read the list together with the two records of B-25, and say which ones look wrong, if any.
- **B:** accept them all without reading.
- **Blocks now:** closing Phase 1.

### B-36: One server test can fail on a busy PC

- **What:** `TheAppDoesNotStartWithoutTheParishTimeZone` failed once on 2026-12-24, while all script tests ran beside it. Alone it passed 3 of 3, and the full run after that passed 212 of 212. The app is fine: the test tool sometimes finds it already closed and reports another error than the test expects.
- **A (recommended):** make the test steady in Phase 2. Why: it changes no app code, and a wrong failure only needs a second run.
- **B:** fix it before the merge.
- **Blocks now:** nothing.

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
- **B-33, GitHub's own no-reply address:** allowed, that one exact address (D-110).
- **B-35, the database check:** it asks the database every time and stops after three seconds (D-111).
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

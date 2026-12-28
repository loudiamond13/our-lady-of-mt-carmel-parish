# Backlog for the owner

*Created: 2026-12-23T01:26:26-06:00 · Updated: 2026-12-27T20:32:54-06:00*

Questions, approvals and manual checks parked while the owner is away. Nothing here is decided. Each answer becomes a dated ruling in `PROJECT.md`.

## Waiting for an answer

- **B-38, one gap in the icon rule (Phase 3, plan 03-03, 2026-12-27):** loading all of `lucide-react` on demand, with `import('lucide-react')`, brings in the whole icon set and makes the page heavy. The lint rule cannot refuse that and still allow icons by name. No code does it today. It blocks nothing.
  - A (recommended): leave it, and let code review catch it. It is rare and costs nothing.
  - B: add a small script check for it.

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
- **B-36, the server test that can fail on a busy PC:** made steady early in Phase 2 (D-115).
- **B-37, the private finding of the last Phase 1 check:** fixed early in Phase 2 (D-116).
- **B-23, the merge of Phase 1:** the owner told the session to merge it once the checks were green. Merged on 2026-12-24, and `ci` and `hygiene` pass on `main` (D-113).
- **B-25 and B-34, the two records and the 18 judged rules:** the owner read them all, and all are fine (D-112).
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

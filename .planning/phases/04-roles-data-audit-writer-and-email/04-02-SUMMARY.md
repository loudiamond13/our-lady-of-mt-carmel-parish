---
phase: 04-roles-data-audit-writer-and-email
plan: "02"
subsystem: security
tags: [banned-api-analyzer, rs0030, roles, permissions, build-gate]

requires:
  - phase: 04-roles-data-audit-writer-and-email
    provides: Roles, grants and permission codes (plan 04-01)
  - phase: 01-core-gates
    provides: BannedSymbols.txt and RS0030 as a build error
provides:
  - A build error for seven calls that ask for a role by name
  - One named exception, on the planted action that a test shows is refused
affects: [phase-05-sign-in, phase-06-users-and-roles]

actuals:
  tokens: 533
  tasks: 2
  commits: 1

commits: 1
plan_head_before: bf236230b3bf3f8ceaa08161174bf664869b4653
plan_head_after: e72fdfe947009e0e2bed25832b639f0add46eaa3

tech-stack:
  added: []
  patterns:
    - "A rule on who may do what is enforced by the build, with each ban seen to fail once"

key-files:
  created: []
  modified:
    - BannedSymbols.txt
    - OLMCP.Server.Tests/Support/PlantedEndpoints.cs

key-decisions:
  - "Seven calls are banned, not four: the interfaces and the role requirement built without their own lines"
  - "A compared role name and a read role claim stay with code review (B-151 asks the owner)"

patterns-established:
  - "When a call is banned, ban the same member on its interface too: the ban on the class does not cover it"

requirements-completed: [ROLE-02]

coverage:
  - id: D1
    description: "A call that asks for a role by name does not build"
    requirement: ROLE-02
    verification:
      - kind: other
        ref: "dotnet build OLMCP.Server.Tests/OLMCP.Server.Tests.csproj, with one planted use of each banned call, seen to stop with RS0030"
        status: pass
    human_judgment: false
  - id: D2
    description: "The planted action with a role on its access rule is still refused"
    requirement: ROLE-02
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Shared/Security/EndpointPolicyTests.cs"
        status: pass
    human_judgment: false

duration: 4min
completed: 2026-12-31
status: complete
created: "2026-12-31T01:11:00-06:00"
updated: "2026-12-31T01:10:55-06:00"
---

# Phase 4 Plan 02: Refuse access by role name Summary

**The build now stops any code that asks for a role by name through the framework, with one named exception in the tests.**

## Performance

- **Duration:** about 4 minutes
- **Started:** 2026-12-31T01:07:04-06:00
- **Completed:** 2026-12-31T01:11:00-06:00
- **Tasks:** 2
- **Files changed:** 2

## Accomplishments

- Seven lines in `BannedSymbols.txt`, each with the reason "Check a permission, never a role name."
- The list goes to both projects, so the server and the tests are covered.
- One pragma around one line in `PlantedEndpoints.cs`, with its reason. No rule is off for a file, a project or a folder.
- No rule searches for the words of a role name.

## Proof of each ban

Every error below is what the build printed. The help link at the end of each is left out.

The four bans of the plan. The fourth was seen on the real line, before the pragma was added:

```
OLMCP.Server.Tests\Support\PlantedEndpoints.cs(23,34): error RS0030: The symbol 'AuthorizeAttribute.Roles' is banned in this project: Check a permission, never a role name.
```

The other three, from a scratch file in the server project:

```
OLMCP.Server\ZzScratchBans.cs(10,51): error RS0030: The symbol 'ClaimsPrincipal.IsInRole(string)' is banned in this project: Check a permission, never a role name.
OLMCP.Server\ZzScratchBans.cs(11,62): error RS0030: The symbol 'AuthorizationPolicyBuilder.RequireRole(params string[])' is banned in this project: Check a permission, never a role name.
OLMCP.Server\ZzScratchBans.cs(12,62): error RS0030: The symbol 'AuthorizationPolicyBuilder.RequireRole(IEnumerable<string>)' is banned in this project: Check a permission, never a role name.
```

The three added bans. With only the four lines, the same scratch file built these three uses with no error. With the three new lines:

```
OLMCP.Server\ZzScratchBans.cs(13,46): error RS0030: The symbol 'IPrincipal.IsInRole(string)' is banned in this project: Check a permission, never a role name.
OLMCP.Server\ZzScratchBans.cs(14,50): error RS0030: The symbol 'IAuthorizeData.Roles' is banned in this project: Check a permission, never a role name.
OLMCP.Server\ZzScratchBans.cs(15,33): error RS0030: The symbol 'RolesAuthorizationRequirement.RolesAuthorizationRequirement(IEnumerable<string>)' is banned in this project: Check a permission, never a role name.
```

The scratch file was deleted before the commit.

## Task Commits

1. **Task 1: ban the ways to ask for a role by name**: `e72fdfe` (build)
2. **Task 2: see that nothing else changed**: no commit, because no file needed a change

## Test results

| Command | Result |
|---------|--------|
| `dotnet build` of the test project, not incremental, after the scratch file was deleted | exit 0, 0 warnings, 0 errors |
| `server-tests.mjs --filter-class "*EndpointPolicyTests" --minimum-expected-tests 10` | exit 0, total 17, passed 17, failed 0, skipped 0 |
| `server-tests.mjs --minimum-expected-tests 500` | exit 0, total 615, passed 615, failed 0, skipped 0 |
| `dotnet format --verify-no-changes --no-restore`, test project and server project | exit 0 both |

The whole output of the full run is in `TestResults/04-02-full.log`, outside git. The busy check before it found no listener on our ports and no test or build process. Coverage was not measured: the plan does not ask for it and no app code changed.

## ROLE-02

Plans 04-01 and 04-02 together cover it, so it is marked complete:

- Roles and grants are rows in the database (04-01).
- Renaming both roles changes no permission (04-01).
- No code asks by role name today. A search finds only the planted action in the tests.
- The build refuses the seven calls (this plan).

What the build does not catch:

- Code that compares the text of a role name, for example in a database query.
- Code that reads a role name from the claims of a signed-in user.
- The role calls of the Identity user manager. That package is not here yet. The plan leaves them to Phase 5.

The first two are parked as B-151. The ROLE-07 protection of IT Admin accounts is not built yet.

## Decisions Made

- Three bans were added to the four of the plan. See below.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical] Three ways to ask for a role by name still built**
- **Found during:** Task 1
- **Issue:** the plan's first truth is that code asking for a role by name does not build. With the four lines, `IPrincipal.IsInRole`, setting `IAuthorizeData.Roles` and `new RolesAuthorizationRequirement` still built. This is threat T-04-05.
- **Fix:** one line for each, with the same reason. No other exception was needed.
- **Files modified:** `BannedSymbols.txt`
- **Verification:** each was seen to stop the build.
- **Committed in:** `e72fdfe`

**Total deviations:** 1 auto-fixed (missing critical).
**Impact on plan:** seven bans instead of four. No package was added or changed.

## Issues Encountered

None. No test failed, and the fault of B-150 did not show in this run.

## Known Stubs

None.

## User Setup Required

None.

## Next Phase Readiness

- Phase 5 adds the role calls of the Identity user manager to the same list.
- New access rules must name a permission or a policy.

---
*Phase: 04-roles-data-audit-writer-and-email*
*Completed: 2026-12-31*

## Self-Check: PASSED

The two changed files and commit `e72fdfe` are on this branch, and the scratch file is gone.

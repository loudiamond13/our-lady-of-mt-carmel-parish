---
phase: 01-core-gates
plan: "07"
subsystem: api
tags: [authorization, default-deny, endpoint-test, csp, hsts, https-redirect, security-headers, webapplicationfactory, tdd]
created: "2026-12-23T10:02:53-06:00"
updated: "2026-12-23T10:25:19-06:00"

requires:
  - phase: 01-core-gates
    provides: "AppFactory and the temporary test database (01-06); slice rules and the test layout (01-05)"
provides:
  - "A test that fails when an endpoint has no named policy and is not on the short public list"
  - "A test that fails when a controller route does not start with api/v1/"
  - "Security headers on every answer, HTTPS redirect on port 443 and HSTS of one day"
affects: [01-08 (error answers and planted actions), 01-10 (first run in Visual Studio), 01-11 (end-to-end run must use HTTPS), 01-14 (host answer 3), Phase 3 (deploy and forwarded headers)]

actuals:
  tokens: 5127
  tasks: 2
  commits: 4
plan_head_before: dc45435626d402f03111c741257cf9b14de89ead
plan_head_after: 2c145a1cfb3e0273fa2577b8c855aebfecaa5dfb

tech-stack:
  added: []
  patterns:
    - "AppFactory.WithoutDatabase(environment, planted, webRoot) for tests that need no server"
    - "Made-up controllers live in OLMCP.Server.Tests.Support.Planted and are added only to a test app that asks"
    - "A new public route needs a line in EndpointPolicyTests"

key-files:
  created:
    - OLMCP.Server.Tests/Shared/Security/EndpointPolicyTests.cs
    - OLMCP.Server.Tests/Shared/Security/SecurityHeaderTests.cs
    - OLMCP.Server.Tests/Support/PlantedEndpoints.cs
    - OLMCP.Server/Shared/Security/SecurityHeaders.cs
  modified:
    - OLMCP.Server.Tests/Support/AppFactory.cs
    - OLMCP.Server/Program.cs

key-decisions:
  - "The framework's catch-all for files missing from the asset list is turned off. It declared no access, so it could serve nothing."
  - "Referrer-Policy is no-referrer, the strictest value. The plan asked for a value and named none. The owner confirmed it (D-70)."
  - "The security headers sit before the HTTPS redirect, so the redirect carries them too."
  - "The redirect stays temporary (307), so browsers do not keep it longer than the one day of D-58."
  - "Who may read the API description is unchanged (backlog B-3)."

requirements-completed: [ROLE-08, API-01, SEC-04]

coverage:
  - id: D1
    description: "An endpoint with no named policy that is not on the public list is reported, and an undeclared action answers 401"
    requirement: "ROLE-08"
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Shared/Security/EndpointPolicyTests.cs (13 passed)"
        status: pass
    human_judgment: false
  - id: D2
    description: "A controller outside api/v1/ is reported"
    requirement: "API-01"
    verification:
      - kind: integration
        ref: "EndpointPolicyTests.cs#APlantedControllerOutsideApiV1IsReported"
        status: pass
    human_judgment: false
  - id: D3
    description: "Every answer carries the strict Content Security Policy, nosniff and no-referrer, and names no server"
    requirement: "SEC-03"
    verification:
      - kind: integration
        ref: "OLMCP.Server.Tests/Shared/Security/SecurityHeaderTests.cs (16 passed)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Plain HTTP goes to HTTPS, and HSTS is max-age=86400 only, outside Development"
    requirement: "SEC-04"
    verification:
      - kind: integration
        ref: "SecurityHeaderTests.cs#PlainHttpIsSentToHttps, #EveryAnswerCarriesTheSecurityHeaders, #DevelopmentSendsNoHsts"
        status: pass
    human_judgment: false

duration: 10min
completed: 2026-12-23
status: complete
---

# Phase 1 Plan 07: Nothing public by accident, HTTPS and strict headers Summary

**A test now fails when an endpoint does not say who may use it, and every answer carries a strict script policy and goes over HTTPS only.**

## Performance

- **Duration:** about 10 min
- **Started:** 2026-12-23T15:54:26Z
- **Completed:** 2026-12-23T16:02:53Z
- **Tasks:** 2 of 2
- **Files:** 6

## Task Commits

1. **Task 1: declared access:** `907e1d9` (test), `d408078` (feat)
2. **Task 2: headers and HTTPS:** `967ea7d` (test), `2c145a1` (feat)

## What the app already did

The refusing default and fallback policy, the 404 for unknown `/api` paths and the 401 for a missing file outside `/api` were there before. They were not rewritten.

## Evidence

Run on 2026-12-23 at `2c145a1`.

| Check | Result |
|---|---|
| Verify 1: `EndpointPolicyTests`, at least 6 | exit 0, 13 passed, 0 failed, 0 skipped |
| Verify 2: no planted code in the server project | exit 0 |
| Verify 3: `SecurityHeaderTests`, at least 6 | exit 0, 16 passed, 0 failed, 0 skipped |
| Verify 4: full server test project, at least 30 | exit 0, 136 passed, 0 failed, 0 skipped |
| Release build, no incremental | 0 Warning(s), 0 Error(s) |
| Full project in Release | 136 passed, 0 failed, 0 skipped |
| `node --test "tools/**/*.test.mjs"` | 191 passed, 0 failed |
| `node tools/gates/private-details.mjs --history` | exit 0 |
| Commit hook on every commit | no leaks found |

No flaky test was seen. No package was added.

### Planted cases

Each was a short edit that was run and then undone. None was committed.

| Edit | What failed |
|---|---|
| No fallback policy | the undeclared action answered 200 in two tests |
| A cookie and `X-Powered-By` added, HSTS also in Development | 7 header tests |

The real Kestrel test failed before the change with `Server: Kestrel`. The in-memory test server adds no such header, so that test starts Kestrel on a free local port.

A temporary test with the built client in place gave, in Testing and in Development: 200 for `/favicon.svg`, `/index.html`, `/` and a page path, 401 for `/missing.js`, and the policy on all of them. It was removed, because the client is not built for the server tests.

## TDD Gate Compliance

Each `feat` commit follows its `test` commit. The classifier returned `RED_EVIDENCE_OK` for both.

| Tests | Before the code | Target that failed | After |
|---|---|---|---|
| Endpoint rules (stand-in checks that report nothing) | 4 of 13 failed | the four planted routes were not reported | 13 pass |
| Headers (the app as it was) | 15 of 16 failed | plain HTTP answered 503 in place of a redirect | 16 pass |

## Deviations from Plan

### Auto-fixed

**1. [Rule 2] A framework endpoint declared no access**
- **Found during:** Task 1, by the new check
- **Issue:** In build output the static asset step adds a catch-all `{**path:file}` for files missing from its list. It had no policy and was not public. It was refused every time, so it could serve nothing.
- **Fix:** Turned off with the framework's own setting, `DisableStaticAssetNotFoundRuntimeFallback`, in `Program.cs`. A missing file still answers 401.
- **Commit:** `d408078`

### Smaller differences from the plan text

- The page fallback's route is `{*path:nonfile}`. The public list uses that exact text.
- Static files are known by their metadata, not by name.
- The check also reports a public endpoint that is not on the list, and an action that asks for a role but names no policy.
- The test namespace is `OLMCP.Server.Tests.Security`, without `Shared` (CA1716). The folder is as the plan says.
- `AppFactory` now always drops the server's user secrets, so a test in Development cannot read them.

**Total deviations:** 1 auto-fixed.

## Requirements

`ROLE-08`, `API-01` and `SEC-04` are marked done. `SEC-03` waits for Plan 11, which loads the built page in a real browser under this policy.

- `API-01`: the server has no real controller yet. The rule is in place and proven on planted code.
- `SEC-04`: proven on the app. What the host does in front of it is not known yet (host answer 3).

## Notes for later plans

### Plan 08

- Put the error handler before `UseSecurityHeaders`. The headers set there are added when the answer starts, so they stay on error answers.
- `UseHsts` writes its header at once. An error handler clears headers, so an HTTPS error answer may lose HSTS. Test it on `https://parish.example.test`, outside Development.
- The endpoint tests expect an exact list of planted routes. A new planted action needs `[Authorize(PlantedAccessController.Policy)]` and a route under `api/v1/`.
- In Development the built-in error page is likely to show without styles under the policy. Not tried.

### Plan 10

- In Development the redirect finds the HTTPS port from the launch profile, as before. A first run in Visual Studio has not been tried with the new headers.

### Plan 14 and Phase 3

- **Forwarded headers.** If the host ends HTTPS at a proxy, the app sees plain HTTP. It would then redirect every request without end and send no HSTS. It needs forwarded headers that trust only the host's proxy. This waits for host answer 3 (D-49). None were added.
- **Server names.** The web host may add `X-Powered-By` or its own `Server` header. Check on the first deploy.

## Known Stubs

None.

## After the plan

- D-70: `no-referrer` stays.
- D-71: the endpoint test accepts only listed access rules. The new test failed first (1 of 14), then the full project passed (176 passed, 0 skipped).

## Open for the owner

- Backlog B-3, who may read the API description, is still open.

---
*Phase: 01-core-gates*
*Completed: 2026-12-23*

## Self-Check: PASSED

The four new files exist, and the 4 commits are ancestors of HEAD.

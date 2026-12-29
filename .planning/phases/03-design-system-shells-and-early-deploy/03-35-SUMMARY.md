---
phase: 03-design-system-shells-and-early-deploy
plan: "35"
subsystem: infra
tags: [github-actions, early-checks, web-deploy, zap, codeql]

requires:
  - phase: 03-design-system-shells-and-early-deploy
    provides: "Plan 17: the deploy workflow. Quick round 261229-gw2: the install of betterleaks in the Windows job"
provides:
  - "A green run of all checks of a pull request on the work of phase 3 so far"
  - "Proof that Web Deploy and betterleaks work on GitHub's Windows machine"
affects: [03-32 first deploy]

plan_head_before: 4ed79c17897602319128a45b106c1d6101c6e355
plan_head_after: 8f680ed7e72049f6c843997d678ec9d6cdd3eef7

key-files:
  created:
    - .planning/phases/03-design-system-shells-and-early-deploy/03-EARLY-CHECKS.md
    - tools/get-tools.test.mjs
  modified:
    - tools/get-tools.sh
    - olmcp.client/src/modules/public/components/PublicHeader.tsx
    - olmcp.client/src/modules/public/components/PublicHeader.test.tsx
    - tools/share-picture/arch-colors.test.mjs
    - tools/accepted-findings.json
    - tools/gates/findings.test.mjs

key-decisions:
  - "D-335: early push, with repairs until the checks pass"
  - "D-336: ZAP warning 10027 is accepted for the built files"

requirements-completed: []
created: "2026-12-29T12:26:12-06:00"
updated: "2026-12-29T12:26:12-06:00"
---

# Phase 3 Plan 35: Early checks on GitHub

**The branch is on GitHub in a pull request that is not for merging yet. The first run found four problems. The second run is green.**

## What was done

- The owner said yes to the push and to repairs (D-335).
- Four problems were found. Three are repaired, and the owner accepted the fourth (D-336). The list is in `03-EARLY-CHECKS.md`.

## Files changed by a repair

The files under `modified` above, and the new test `tools/get-tools.test.mjs`.

## Differences from the plan

- The plan named the last commit of wave 4. The push took the newest checked commit instead, as D-335 says.
- The orchestrator did this plan itself, without a separate agent.
- The repair for CodeQL has no failing test on the PC, because CodeQL runs on GitHub only. Its first run there is the failing check.

## Not run

- Firefox and WebKit: the weekly run uses them, a pull request does not.
- The deploy workflow. No requirement is closed by this plan, because the first deploy is still to come.

## Self-Check: PASSED

- All 16 checks of the pull request passed on `8f680ed`.
- Nothing was merged, and no deploy was started.

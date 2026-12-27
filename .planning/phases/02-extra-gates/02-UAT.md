---
status: complete
phase: 02-extra-gates
source: [02-VERIFICATION.md]
started: 2026-12-26T14:05:15-06:00
created: 2026-12-26T14:05:15-06:00
updated: 2026-12-26T15:42:16-06:00
---

# Phase 2: checks by the owner

## Current Test

[testing complete]

## Tests

### 1. The two Monday timers
expected: One scheduled run of `codeql.yml` and one of `weekly.yml` on `main`, both green
result: skipped
reason: The owner ruled that Phase 2 does not wait for them (D-225, D-231). They are looked at after Monday 2026-12-28

### 2. The text on the run pages
expected: Signed in, run 51992561510 shows the package name and a digest that starts with 8aa6cc03, and run 51757293372 shows the new part of the database script as readable SQL
result: pass
reported: "Yes, both pages match" (owner, 2026-12-26)

### 3. Four pushes with a scan that was not clean
expected: The owner accepts them, or makes a ruling
result: pass
reported: "Yes" to accepting them (D-230)

### 4. The 75 judged "must not" rules
expected: The owner accepts all 75, or names the ones not accepted
result: pass
reported: "Yes, accept all 75 as recommended" (D-232)

## Summary

total: 4
passed: 3
issues: 0
pending: 0
skipped: 1
blocked: 0

## Gaps

None.

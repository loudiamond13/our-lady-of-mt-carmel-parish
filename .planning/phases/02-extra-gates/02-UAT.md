---
status: testing
phase: 02-extra-gates
source: [02-VERIFICATION.md]
started: 2026-12-26T14:05:15-06:00
created: 2026-12-26T14:05:15-06:00
updated: 2026-12-26T14:05:15-06:00
---

# Phase 2: checks by the owner

## Current Test

number: 2
name: The text on the run pages
expected: |
  Run 51992561510 names the package olmcp-5b0d33fafd0bc109f0c6370897c0ed1e95a51fc8 and a digest that starts with 8aa6cc03.
  Run 51757293372 shows the new part of the database script as readable SQL.
awaiting: user response

## Tests

### 1. The two Monday timers
expected: One scheduled run of `codeql.yml` and one of `weekly.yml` on `main`, both green
result: skipped
reason: The owner ruled that Phase 2 does not wait for them (D-225, D-231). They are looked at after Monday 2026-12-28

### 2. The text on the run pages
expected: Signed in, run 51992561510 shows the package name and a digest that starts with 8aa6cc03, and run 51757293372 shows the new part of the database script as readable SQL
result: [pending]

### 3. Four pushes with a scan that was not clean
expected: The owner accepts them, or makes a ruling
result: pass
reported: "Yes" to accepting them (D-230)

## Summary

total: 3
passed: 1
issues: 0
pending: 1
skipped: 1
blocked: 0

## Gaps

None.

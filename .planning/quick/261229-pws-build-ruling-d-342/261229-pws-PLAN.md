---
quick_id: 261229-pws
title: Build the ruling D-342
type: execute
created: "2026-12-29T18:14:55-06:00"
updated: "2026-12-29T18:14:55-06:00"
---

# Build the ruling D-342

One task, a failing test first. The weekly run tests Chromium, Firefox and WebKit in one job each, side by side.

- Files: `.github/workflows/ci.yml`, `olmcp.client/playwright.config.ts`, `tools/gates/workflow-content.test.mjs`.
- Every test still runs in every browser. The 40 minute limit of a job does not change. A pull request still uses Chromium only.
- A browser that fails does not stop the others.

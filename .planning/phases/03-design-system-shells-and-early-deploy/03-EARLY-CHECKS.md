# Early checks of phase 3 on GitHub

*Created: 2026-12-29T12:26:12-06:00 · Updated: 2026-12-29T12:26:12-06:00*

## Answer

A: yes, and repairs may be pushed to this pull request until its checks pass (D-335, owner, 2026-12-29).

## What was pushed

| Push | Commit | Before the push |
|---|---|---|
| First | `4ed79c1` | Full check on the PC: 17 of 17 steps. Four scans of the whole history: nothing found |
| Repairs | `8f680ed` | Full check on the three repairs: 17 of 17. After the entry of D-336: all 1672 script tests. Four scans: nothing found |

Pull request: https://github.com/loudiamond13/our-lady-of-mt-carmel-parish/pull/25. It says that it is not for merging yet. Nothing was merged, and `deploy.yml` was not started.

## Results

First run: https://github.com/loudiamond13/our-lady-of-mt-carmel-parish/actions/runs/52580488336. Second run: https://github.com/loudiamond13/our-lady-of-mt-carmel-parish/actions/runs/52583978367.

| Job | First run | Second run |
|---|---|---|
| server | passed | passed |
| web | failed | passed |
| browser (Chromium) | passed | passed, 240 tests |
| lighthouse | passed | passed: performance 100 in five runs, accessibility 100 |
| published-app | failed | passed |
| zap | failed, 1 finding | passed |
| CodeQL, C# | passed | passed |
| CodeQL, JavaScript | failed, 1 finding | passed |
| hygiene | passed | passed |
| package | skipped, because other jobs failed | passed |

Web Deploy is on the build machine, and the kept folders and the offline page stayed as they were: 13 of 13 tests of the keep rules passed. The install of betterleaks on Windows works (D-332).

Not run: Firefox and WebKit. A pull request uses Chromium only, and the weekly run uses all three.

## Problems and outcomes

| Problem | Outcome |
|---|---|
| `published-app`: the Windows machine has no `unzip`, so betterleaks could not be installed. The first deploy would have stopped there too | Repaired test first: `be5714f`, `e6ef14e` |
| `web`: at 768 px with text at 200%, "Sacraments" was a little wider than its column on Linux | Repaired test first: `703112a`, `532c25d` |
| CodeQL alert 19 | Repaired in `16e9033`. It was in a test, not in the site |
| ZAP alert 20 | Accepted by the owner (D-336) |

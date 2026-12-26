---
phase: 02-extra-gates
plan: "34"
subsystem: testing
tags: [secrets, key-files, deploy-package, gitignore, client-layout, runtime-packs, node-test]
created: "2026-12-25T20:42:00-06:00"
updated: "2026-12-25T20:42:00-06:00"

requires:
  - phase: 02-extra-gates
    provides: "The package check (02-09), the runtime pack check (02-06) and the shared comment helper (02-29)"
provides:
  - "`tools/gates/key-files.mjs`: one list of private key files for the commit check, CI and the package check"
  - "Private key files are ignored, refused by the hook and refused in CI, by their name"
  - "The package check refuses key files, source maps, database files and backups, archives, `.npmrc`, other `.sql` files and compressed files that are no copy"
  - "The layout check sees more stylesheet types and `.mts` and `.cts`, and the runtime pack check needs the .NET runtime pack"
affects: ["02-31", "02-36", "02-26", "02-27"]

actuals:
  tokens: 5953
  tasks: 3
  commits: 6

commits: 6
plan_head_before: 0eadcbe923d2d31ce3665fce53c3a2d8650fbfdc
plan_head_after: f915fa221b283bbf1c8531e0340de181f1667540

tech-stack:
  added: []
  patterns:
    - "A file that the scans may not be able to read is refused by its name"

key-files:
  created:
    - tools/gates/key-files.mjs
    - tools/gates/key-files.test.mjs
  modified:
    - .gitignore
    - tools/gates/hidden-files.mjs
    - tools/gates/hidden-files.test.mjs
    - tools/gates/package-content.mjs
    - tools/gates/package-content.test.mjs
    - tools/gates/client-layout.mjs
    - tools/gates/client-layout.test.mjs
    - tools/gates/runtime-packs.mjs
    - tools/gates/runtime-packs.test.mjs

key-decisions:
  - "A binary key file gets the key line and, as before, the line about a file that cannot be read"
  - "The new file types of the package check also count for folder names, as the old ones did"

requirements-completed: []

coverage:
  - id: D1
    description: "A private key file is ignored, and refused at commit and in CI by its name alone (D-207)"
    requirement: "CI-02"
    verification:
      - kind: unit
        ref: "node --test tools/gates/key-files.test.mjs tools/gates/hidden-files.test.mjs"
        status: pass
      - kind: other
        ref: "node tools/gates/hidden-files.mjs --history"
        status: pass
    human_judgment: false
  - id: D2
    description: "The package check refuses files that do not belong in a deploy, and passes the copies of the publish step (D-207)"
    requirement: "CI-03"
    verification:
      - kind: unit
        ref: "node --test tools/gates/package-content.test.mjs"
        status: pass
    human_judgment: false
  - id: D3
    description: "The layout check and the runtime pack check see every type they were made for"
    requirement: "GATE-05"
    verification:
      - kind: unit
        ref: "node --test tools/gates/client-layout.test.mjs tools/gates/runtime-packs.test.mjs"
        status: pass
      - kind: other
        ref: "node tools/gates/client-layout.mjs"
        status: pass
    human_judgment: false

duration: 6min
completed: 2026-12-25
status: complete
---

# Phase 2 Plan 34: Key files and deploy files are refused Summary

**Private key files are now refused at commit, in CI and in the deploy package, and the package check also refuses maps, database files, archives and stray compressed files**

## Performance

- **Duration:** about 6 min after the reading
- **Started:** 2026-12-26T02:35:51Z
- **Completed:** 2026-12-26T02:41:16Z
- **Tasks:** 3
- **Files modified:** 11

## Accomplishments

- One list in `key-files.mjs` names the key types (`.pfx`, `.p12`, `.p8`, `.pem`, `.key`, `.ppk`, `.jks`, `.keystore`) and names (`id_rsa`, `id_dsa`, `id_ecdsa`, `id_ed25519`), in any letter case.
- The commit hook and CI refuse such a file, also when it holds plain text. A commit that removes one passes. The hook file and the workflow files did not change.
- `.gitignore` has a line for each type and name, and a test keeps it in step with the list. No tracked file is ignored by it.
- The package check refuses the new types in any folder. A `.br` or `.gz` file passes only as the copy of a file beside it in `app/wwwroot`.
- `.styl`, `.stylus`, `.pcss`, `.postcss` and `.sss` count as stylesheets. A `.mts` or `.cts` file under `src` is refused.
- The runtime pack check ends with 2 when the .NET runtime pack is not in the list.

## Task Commits

1. **Task 1: No private key file gets into the repo** - `4b6cb17` (test), `cbade42` (fix)
2. **Task 2: The package holds nothing that does not belong in a deploy** - `f005fe8` (test), `5d27810` (fix)
3. **Task 3: Three rules see what they were made for** - `ef9fa97` (test), `f915fa2` (fix)

## TDD Gate Compliance

Each test commit comes before its fix.

| Red run | Target test | Why it failed | Verdict |
|---|---|---|---|
| Task 1: 6 of 21 failed | a staged key file is refused by its name, also when it holds plain words | the check did not look at names | `RED_EVIDENCE_OK` |
| Task 2: 42 of 107 failed | app/site.bak has no place in a package | the package check let the file pass | `RED_EVIDENCE_OK` |
| Task 3: 5 of 45 failed | a list of packs without the .NET runtime pack is an error | nothing asked for that pack | `RED_EVIDENCE_OK` |

All failures were assertions.

For the red run of Task 1, a stand-in for `key-files.mjs` that knew no file lay there for the run only, so that the tests failed on assertions and not on a missing module. It was removed before the commit. A second run with the two lists filled in showed the ignore list test failing on the missing `*.p12` line.

## Checks

| Check | Result |
|---|---|
| `node --test` on `key-files` and `hidden-files` tests | 21 pass, 0 fail, 0 skipped |
| `node --test "tools/gates/package-content.test.mjs"` | 107 pass, 0 fail, 0 skipped |
| `node --test` on `client-layout` and `runtime-packs` tests | 45 pass, 0 fail, 0 skipped |
| `node --test "tools/**/*.test.mjs"` | 1195 pass, 0 fail, 0 skipped |
| `node tools/gates/hidden-files.mjs --history` | exit 0, no file named |
| `node tools/gates/client-layout.mjs` | exit 0, no file named |
| `node tools/gates/workflow-rules.mjs` | exit 0 |
| `git ls-files -ci --exclude-standard` | empty |

The busy check before the wide run showed no listener on our ports and only idle editor helpers.

The whole runtime pack check was not run, as it asks nuget.org. Only its new rule was tried on the local restore, which names the .NET runtime pack.

## Earlier packages on this PC

None of their file names is refused. Each path of `TestResults/package` and `TestResults/package-0223` was listed and given to `checkPaths`, with a short script run by `node --input-type=module -e`:

```js
const walk = (base = '') => readdirSync(folder + base, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? [base + e.name + '/', ...walk(base + e.name + '/')] : [base + e.name]);
console.log(checkPaths(walk()).length);
```

| Package | Entries | `.br` and `.gz` | `.sql` | Findings |
|---|---|---|---|---|
| `TestResults/package` | 419 | 8 | 1 | 0 |
| `TestResults/package-0223` | 422 | 10 | 1 | 0 |

## Files Created/Modified

- `tools/gates/key-files.mjs` - the list of private key files and `isKeyFile`
- `tools/gates/hidden-files.mjs` - refuses a key file by its name
- `tools/gates/package-content.mjs` - the longer list, and the rules for `.sql`, `.br` and `.gz`
- `tools/gates/client-layout.mjs` - more stylesheet types, `.mts` and `.cts`
- `tools/gates/runtime-packs.mjs` - needs the .NET runtime pack
- `.gitignore` - a line for each key type and name
- The test file of each, and the new `key-files.test.mjs`

## Decisions Made

None that changes the plan. Two small forms are named under `key-decisions`.

## Deviations from Plan

None - plan executed as written. `requirements-completed` is empty, because later plans share the three requirements.

## Issues Encountered

None.

## Next Phase Readiness

Plan 31 is next. The new rules run on GitHub with the first push of the branch, in Plan 26.

As the plan says, a key file with a harmless name is not seen by this rule, and the package check does not unpack a `.br` or `.gz` copy to compare it with its original.

---
*Phase: 02-extra-gates*
*Completed: 2026-12-25*

## Self-Check: PASSED

The created files exist, and the six task commits are in the branch.

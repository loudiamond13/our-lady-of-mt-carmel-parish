# Phase 2: Extra gates - Pattern Map

*Created: 2026-12-24T11:01:00-06:00 · Updated: 2026-12-24T11:01:00-06:00*

**Mapped:** 2026-12-24
**Files analyzed:** 38 (20 new, 18 changed). A script and its test count as one
**Analogs found:** 34 of 38

All paths start at the repo root. Line numbers are from branch `gsd/phase-02-extra-gates` at commit `b446eab`. Every analog is tracked in git. Names of new files are the proposals from `02-RESEARCH.md`.

## Change these tests first

These tests hold exact content. Edit the test, see it fail, then edit the file.

| When you change | Change this first | What it holds |
|---|---|---|
| `.github/workflows/ci.yml`, `hygiene.yml` | `tools/gates/workflow-content.test.mjs` lines 13-341 | Every trigger, job setting and step, in order. Step names, comments and action commits are left out |
| The same, for the "refused" samples | same file, lines 407-447 | 32 text swaps. Each fails with "the sample no longer matches the workflow" when its text is gone. Lines 414, 415, 416 and 437 use the shell loop and `needs` list of `gate result`. Line 421 uses the `npm run e2e` step |
| A new workflow file | same file, lines 8-9, 396-399 and 442 | Reads only two files. Line 442 picks `ci` or else `hygiene`, so a third name would be compared with the wrong file |
| `tools/gates/workflow-rules.mjs`, approved actions | `tools/gates/workflow-rules.test.mjs` lines 113-124 and 146-156 | Line 148 uses `actions/upload-artifact` as its example of an action that is not approved. Once D-134 is on the list, that sample gives another message. Swap it for another action |
| `workflow-rules.mjs`, calling a local workflow | same file, lines 151 and 158-164 | `./.github/actions/local` and a workflow of another repo must stay refused. Add new tests for a local workflow that exists and one that does not |
| `tools/gates/package-age.mjs` line 46, ruling form | `tools/gates/package-age.test.mjs` lines 99-120 and **127** | The test has its own copy of `/^D-\d{2}$/` |
| `tools/gates/package-exceptions.json` | `package-age.test.mjs` lines 129-150, and `dependency-review.test.mjs` | The full list is written out again. The second test compares it with `hygiene.yml` lines 73-88 |
| `tools/repo-settings/settings.json` | `tools/repo-settings/repo-settings.test.mjs` lines 69-105, 107-118, 123-161 and **308** | The calls, their names, GitHub's answers, and the positions `[0, 1, 4, 9]`. Position 9 is the rule today. One new setting moves it to 10 |
| `tools/repo-settings/ruleset.json` | same file, lines 36-67 and 248-251 | A full copy of the rule, and the list of required checks |
| `tools/gates/client-layout.mjs` | `tools/gates/client-layout.test.mjs` lines 175-179 | Expects `public/other.css` to pass. D-108 wants it refused |
| `.npmrc`, `CODEOWNERS`, the pull request template, `Directory.Build.props`, `nuget.config` | `tools/gates/project-settings.test.mjs` | Exact lines or values |

## File Classification

### New files

| File | Role | Data flow | Closest analog | Match |
|---|---|---|---|---|
| `tools/gates/ci-mode.mjs` + test | utility | transform | `tools/gates/commit-titles.mjs`, `tools/gates/hidden-files.mjs` | role-match |
| `tools/gates/gate-result.mjs` + test | utility | transform | `tools/gates/commit-titles.mjs` (input from `env`), shell step in `ci.yml` 163-178 | role-match |
| `tools/gates/size-budgets.mjs` + test | utility | file I/O, transform | `tools/gates/coverage.mjs` | exact |
| `tools/gates/lighthouse-scores.mjs` + test | utility | file I/O, transform | `tools/gates/coverage.mjs` | exact |
| `tools/gates/findings.mjs` + test | utility | file I/O, transform | `tools/gates/nuget-licenses.mjs`, `tools/gates/scan-text.mjs` | role-match |
| `tools/gates/runtime-packs.mjs` + test | utility | request-response, batch | `tools/gates/package-age.mjs` | exact |
| `tools/gates/migration-script.mjs` + test | utility | batch, file I/O | `tools/gates/nuget-licenses.mjs` (runs a .NET tool), `tools/gates/git-changes.mjs` | role-match |
| `tools/gates/package-content.mjs` + test | utility | file I/O | `tools/gates/client-layout.mjs`, `tools/gates/scan-text.mjs` | exact |
| `tools/gates/notices.mjs` + test | utility | file I/O, transform | `tools/gates/licenses.mjs` for reading packages. Nothing writes a report | partial |
| `tools/gates/no-skips.mjs` + test | utility | event-driven, streaming | none | none |
| `tools/merge/merge-pull-request.mjs` + test | utility | request-response | `tools/repo-settings/repo-settings.mjs` | role-match |
| `tools/accepted-findings.json` | config | - | `tools/gates/package-exceptions.json` | exact |
| `.github/workflows/codeql.yml` | config | event-driven | `.github/workflows/ci.yml` | role-match |
| `.github/workflows/zap.yml` | config | event-driven | `.github/workflows/ci.yml`, job `web` | partial |
| `.github/workflows/weekly.yml` | config | event-driven | `.github/workflows/ci.yml`, header only | partial |
| Vitest setup file, outside `src` | test | event-driven | `olmcp.client/src/App.test.tsx` lines 7-19 | exact |
| `/health` browser test in `olmcp.client/e2e/` | test | request-response | `olmcp.client/e2e/home.spec.ts` lines 78-82 | exact |
| `.github/dependabot.yml` | config | - | none | none |
| `README.md` | docs | - | none | none |
| `LICENSE` | docs | - | none | none |

### Changed files

| File | Role | Data flow | Pattern to follow |
|---|---|---|---|
| `.github/workflows/ci.yml` | config | event-driven | Its own jobs |
| `.github/workflows/hygiene.yml` | config | event-driven | Its own steps, line 60 |
| `tools/gates/workflow-content.test.mjs` | test | transform | Its own lists |
| `tools/gates/workflow-rules.mjs` + test | utility | transform | Lines 14-19, 182-196, 218-233 |
| `tools/gates/package-age.mjs` + test | utility | request-response | Line 46 |
| `tools/gates/client-layout.mjs` + test | utility | file I/O | Lines 58-72 |
| `tools/gates/project-settings.test.mjs` | test | file I/O | Lines 6-7, 67-77 |
| `tools/repo-settings/settings.json` | config | - | Lines 2-12 |
| `tools/repo-settings/ruleset.json` | config | - | Lines 25-28 |
| `tools/repo-settings/repo-settings.mjs` + test | utility | request-response | Lines 172-209, 263 |
| `olmcp.client/vite.config.ts` | config | - | Lines 52-66 |
| `olmcp.client/tsconfig.json` | config | - | Line 19 |
| `olmcp.client/playwright.config.ts` | config | - | Lines 9, 20-33, 45-52 |
| `olmcp.client/package.json` and `package-lock.json` | config | - | Exact versions, lines 24-47 |
| `olmcp.client/src/App.test.tsx` | test | event-driven | Drop lines 7-19 once the setup file does this |
| `olmcp.client/src/main.test.tsx` | test | event-driven | Drop the spies in lines 7-18. **Keep line 19**, which clears the page |
| `BannedSymbols.txt` | config | - | Line 28 |
| `OLMCP.Server.Tests/Unit/Shared/Time/ParishClockTests.cs` | test | event-driven | Lines 81-90 |

Also in scope: one private fix with a test (D-116).

## Shared Patterns

### 1. The shape of a gate script
**Source:** `tools/gates/coverage.mjs`
**Apply to:** every new script in `tools/gates`, and the merge script

Header, lines 1-3. It says what fails, how to call it and what each exit code means:
```js
// Fails when server coverage in a Cobertura report is under 90% of lines or 85% of branches.
// Usage: node tools/gates/coverage.mjs <results folder>
// Exit codes: 0 both limits met, 1 under a limit, 2 the report cannot be judged.
```

Run function and last line, lines 63-74:
```js
function run(folder) {
  try {
    if (!folder) throw new Error('give the results folder');
    return judge(serverCounts(readFileSync(findReport(folder), 'utf8')));
  } catch (error) {
    console.error(`coverage check could not run: ${error.message}`);
    return 2;
  }
}

// Anything but a plain import runs the check, so it cannot pass by doing nothing.
if (import.meta.main !== false) process.exitCode = run(process.argv[2]);
```

Rules seen in every script:
- **Exit codes:** 0 clean, 1 findings, 2 could not run. Missing input is always 2, never 0.
- Set `process.exitCode`. Do not call `process.exit`.
- Findings go to `console.error`, totals to `console.log`.
- `run` returns the code. An async script uses `process.exitCode = await run(...)` (`package-age.mjs` lines 280-282).
- Only Node's own modules, with the `node:` prefix. No package.

### 2. How scripts read input

| Input | Copy from |
|---|---|
| A path or a mode in `process.argv` | `coverage.mjs` line 74, `hidden-files.mjs` lines 9-13 |
| Values from a workflow, through `env` | `commit-titles.mjs` lines 32-35 and 50. `run(process.env)` keeps the function easy to test |
| Git | `git` in `git-changes.mjs` lines 6-7. It takes a list of arguments, no shell |
| Commit ids | Check the form first, `git-changes.mjs` lines 19-22 |
| JSON | `parseJson(text, path)` in `package-age.mjs` lines 70-76. It names the file, not its content |
| A project file that must exist | `readProjectFile` in `package-age.mjs` lines 102-107 |

### 3. Text from outside is quoted
**Source:** `tools/gates/commit-titles.mjs` lines 37-38
**Apply to:** titles, file names, test names, finding names, answers from GitHub
```js
// Quoted, so a title cannot start a line that the CI runner would obey.
for (const { where, title } of bad) console.error(`${where}: not a Conventional Commit: ${JSON.stringify(title)}`);
```
For package names use `printable` and `label` (`package-age.mjs` lines 59-61). The test for this is in `repo-settings.test.mjs` lines 332-338. It plants `\n::warning::planted` and checks that no line starts with `::`.

### 4. How tests build fake input and run a script
**Source:** `tools/gates/coverage.test.mjs` lines 46-63
**Apply to:** scripts that read files
```js
async function check(t, files) {
  const dir = await mkdtemp(join(tmpdir(), 'olmcp-coverage-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  for (const [name, content] of Object.entries(files)) {
    await mkdir(dirname(join(dir, name)), { recursive: true });
    await writeFile(join(dir, name), content);
  }
  return run(dir);
}

function run(...args) {
  const result = spawnSync(process.execPath, [script, ...args], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: 60_000,
  });
  return { status: result.status, output: `${result.stdout}${result.stderr}` };
}
```
- `stdio` starts with `'ignore'`, so no script can wait for input. Keep a timeout on each call.
- Samples are built in code by small functions (lines 13-44). There is no folder with sample files today. Keep it that way.
- Test names are full sentences. Each status check passes the output as its message.
- **Test the limit from both sides:** lines 65-94, exactly at the limit, one under, and a number that must not be rounded up.
- **Test missing input:** lines 132-177, no report, two reports, a broken report, no folder. All expect exit 2.

Other kinds of fake:

| Need | Copy from |
|---|---|
| A throwaway git repo | `tools/gates/hidden-files.test.mjs` lines 14-50, or `commit-titles.test.mjs` lines 44-90, which also makes a merge commit |
| A fake registry and a fixed clock | `package-age.test.mjs` lines 14-17 and 281-301. `fetch`, `wait` and `now` are passed in |
| A fake .NET tool | `nuget-licenses.test.mjs` lines 61-75. The `tool` function is passed in |
| A fake `gh` | `repo-settings.test.mjs` lines 174-193 and 613-627 |
| A planted secret | `scan-text.test.mjs` lines 62-67. It is built at run time, so none is stored |

The commit hook also refuses connection strings, emails and local paths in test files. `private-details.mjs` lines 10-36 shows which made-up values pass, such as `127.0.0.1` and `example.test`.

### 5. The approved list is written twice
**Source:** `package-age.test.mjs` lines 122-152, `client-layout.test.mjs` lines 12-32
**Apply to:** `accepted-findings.json`, the three Dependabot lines, the size and score limits
```js
// Written out again here, so a change to the list in the script has to be made twice.
```

### 6. How workflows pin and write their steps
**Source:** `.github/workflows/ci.yml`
**Apply to:** every workflow

Header, lines 1-12: one comment line, `name`, `on`, `permissions: {}`, `concurrency`. Job start, lines 79-97:
```yaml
  web:
    runs-on: ubuntu-24.04
    timeout-minutes: 20
    permissions:
      contents: read
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false
      - uses: actions/setup-dotnet@0f4a354dd5547a28c70b7853dbd95d5b67886e73 # v6.1.0
        with:
          global-json-file: global.json
      - uses: actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0
        with:
          node-version: 24.24.0
```
- Each action has a full commit and its exact version in a comment. The commit and the version must be in `approvedActions` (`workflow-rules.mjs` lines 14-19).
- Each job names a fixed runner, a time limit and its permissions as a list.
- Each image has a sha256 digest (`ci.yml` lines 21-22).
- Client steps use `working-directory: olmcp.client`.
- Package checks come before `npm ci` and before a restore (lines 51-52 and 101-106).
- Untrusted values go through `env` (`hygiene.yml` lines 53-59).
- `continue-on-error` and `pull_request_target` are refused. So is the word "secrets" outside a comment.

Three limits of the tools that read the workflows:
- `workflow-rules.mjs` reads only a small part of YAML (lines 6-8). Two-space steps, one-line lists, no nested `[ ]` or `{ }` with content. Any other shape is a finding.
- `licenses.mjs` lines 119-137 reads line by line. `dotnet publish`, `build`, `format`, `run` and the like need the `.csproj` **on the same line**, also in a folded `>-` text. It joins only lines that end in `\`.
- That check covers every file in `.github/workflows`, so the new files count too.

### 7. Style
Two spaces, single quotes, 120 columns. Short comments that say why. No em dash or en dash.

## Pattern Assignments: scripts

### `tools/gates/ci-mode.mjs`

**Analogs:** `commit-titles.mjs` lines 32-50 for `env` input, `hidden-files.mjs` lines 15-26 for git's `-z` lists.

Git options to copy (`hidden-files.mjs` line 17):
```js
const options = ['--numstat', '-z', '--no-renames', '--diff-filter=d', '--no-ext-diff', '--no-textconv', '--no-color'];
```
Use `--name-only` in place of `--numstat`. **Leave out `--diff-filter=d`**: it hides deleted files, and a deleted `.cs` file is not a docs change.

- Export the decision as a function of draft, event and file list. Test it directly, as `isConventional` is (`commit-titles.mjs` line 8, test lines 14-42).
- Test the git part in a throwaway repo with a real merge commit. Cover the rename from `.cs` to `.md`.
- "Any doubt" gives `full` in the research. The usual exit 2 also fails the gate. Choose one in the plan and test it.
- **No analog:** no script or workflow writes to `GITHUB_OUTPUT` or `GITHUB_STEP_SUMMARY` today.

### `tools/gates/gate-result.mjs`

**Analog:** the shell step in `ci.yml` lines 163-178, now as a script with the shape of `commit-titles.mjs`.

- Read `MODE` and `RESULTS` from `env`. Use `parseJson`. An empty or broken value is exit 2.
- Keep `name: gate result` and `if: ${{ always() }}`. `workflow-rules.mjs` lines 218-233 needs both, and every other job in `needs`.
- The job has `permissions: {}` today. With a checkout it needs `contents: read`.
- `codeql result` can use the same script. The rule at `workflow-rules.mjs` line 284 checks only `ci.yml`, so extend it with a test for `codeql.yml`.

### `tools/gates/size-budgets.mjs` and `tools/gates/lighthouse-scores.mjs`

**Analog:** `coverage.mjs`, whole file.

Limits at the top (line 8), whole numbers for the decision (lines 52-58):
```js
// Rounded down, so a number under the limit never prints as the limit.
const percent = valid === 0 ? 100 : Math.floor((covered * 10_000) / valid) / 100;
console.log(`${kind}: ${covered} of ${valid} (${percent}%), limit ${limit}%`);
// Whole counts, so no rounding can decide the result.
if (covered * 100 < valid * limit) {
```
- For sizes, round the printed number **up**, for the same reason.
- `findReport` (lines 12-17) fails on none and on too many. For Lighthouse, any count but five fails.
- Each value is checked before it is used (lines 32-38). Do the same for a missing score, a `runtimeError` and an odd manifest.

### `tools/gates/findings.mjs` and `tools/accepted-findings.json`

**Analogs:** `package-exceptions.json` for the list, `parseExceptions` and `findException` for reading it, `scan-text.mjs` for reports.

One entry today (`package-exceptions.json` lines 2-9):
```json
  {
    "system": "nuget",
    "name": "Microsoft.Data.SqlClient.SNI.runtime",
    "version": "6.0.3",
    "kind": "license",
    "reason": "Free Microsoft terms, needed to reach SQL Server.",
    "ruling": "D-38"
  },
```
- Check each entry like `package-age.mjs` lines 32-49: every field filled, known kinds only, exact names, a ruling. The ruling form must allow three digits.
- **The report decides, not only the exit code** (`scan-text.mjs` lines 79-83):
```js
const findings = existsSync(report) ? (JSON.parse(readFileSync(report, 'utf8')) ?? []) : undefined;
// Both scanners also exit 1 when they fail, so the report decides.
if (!Array.isArray(findings) || result.status !== (findings.length > 0 ? 1 : 0)) {
  throw new Error(`${scanner} failed: ${result.error?.message ?? result.stderr}`);
}
```
- **Do not copy its printing.** Lines 110-115 name the rule and the file, and line 82 prints the tool's error text. D-122 allows only the count. Test that a planted name and address are not in the output.
- **No analog:** nothing in the repo writes SARIF.

### `tools/gates/runtime-packs.mjs`

**Analog:** `package-age.mjs`. Most of the work is already exported.

| Reuse | From |
|---|---|
| `registryDates` and `checkAges` | `package-age.mjs` lines 155-193 and 221-241. Pass packs as `{ system: 'nuget', name, version }` |
| `licenseAllowed` | `licenses.mjs` lines 31-63 |
| `parseJson`, `readProjectFile`, `label`, `parseExceptions`, `findException` | `package-age.mjs` |

- `run` takes `{ root, now, fetch, wait, log, report }` (line 243). Keep that form, so tests need no network.
- An empty list is an error, as in line 261.
- The advisory lookup is new. The three tries sit inside `registryDates` (lines 162-179) and are not exported. Export them with a test, or repeat them.
- A request carries only names, versions and a generic client name (line 167). A test holds this (`package-age.test.mjs` lines 186-208).

### `tools/gates/migration-script.mjs`

**Analog:** `runTool` in `nuget-licenses.mjs` lines 34-43 for starting a local .NET tool:
```js
return spawnSync(command, ['tool', 'run', 'nuget-license', '--', ...args], {
  cwd: root,
  env: { ...process.env, DOTNET_CLI_TELEMETRY_OPTOUT: '1', DOTNET_NOLOGO: '1' },
  encoding: 'utf8',
  stdio: ['ignore', 'pipe', 'pipe'],
  maxBuffer: 64 * 1024 * 1024,
  timeout: 10 * 60 * 1000,
});
```
- `dotnet-ef` 10.0.16 is in `.config/dotnet-tools.json` lines 5-9. The step `dotnet tool restore` comes first (`ci.yml` line 53).
- Pass the tool in as a function, so tests need no .NET (lines 85 and 102).
- Find added or changed migrations with the git options of `ci-mode.mjs`. Migration files sit in `OLMCP.Server/Data/Migrations`. Leave out `*.Designer.cs` and the snapshot.
- `OLMCP.Server.Tests/Data/MigrationTests.cs` lines 14-25 shows how the applied list is compared today.
- **No analog:** the only migration is empty, and `OLMCP.Server.Tests/Support/SampleNotes.cs` has a sample table but no migration. The sample with real changes must be made.

### `tools/gates/package-content.mjs`

**Analogs:** `client-layout.mjs` for the file walk, `scan-text.mjs` for the scanners, `PublishedAppTests.cs` for the banned files.

Walk a folder (`client-layout.mjs` lines 69-71):
```js
return readdirSync(source, { recursive: true, withFileTypes: true })
  .filter((entry) => !entry.isDirectory())
  .map((entry) => relative(client, join(entry.parentPath, entry.name)).replaceAll('\\', '/'));
```
Banned files to repeat (`OLMCP.Server.Tests/Publishing/PublishedAppTests.cs` lines 49-55): a name with `msalruntime`, or `Microsoft.Identity.Client.NativeInterop.dll`, in any letter case.

- That test also asks for `Microsoft.Data.SqlClient.dll` and `coreclr.dll` (lines 35-37), so an empty folder cannot pass. Do the same, and ask for the web page and the script too.
- Publish options are in lines 66-72 of the same file.
- `scan` in `scan-text.mjs` lines 67-85 runs a scanner on a folder with the right options. It is not exported. Export it with a test, and do not write a second copy. It also removes settings that could swap the scan rules (lines 70-71).
- An empty or missing folder is a finding, as in `client-layout.mjs` line 61.

### `tools/gates/notices.mjs`

**Partial analog.** `npmPackages` (`package-age.mjs` lines 109-126) and `compareInstalled` (`licenses.mjs` lines 82-100) show how to read packages. No script writes a file that ships. Use the research, section "Don't Hand-Roll", for the sources. Test that a missing license text fails.

### `tools/gates/no-skips.mjs` and the client reports

**No analog.** No script here is a test reporter. Use the code in `02-RESEARCH.md`, "A gate that fails on skipped script tests".

- It must export a default function, so the `import.meta.main` line does not apply. Test it by running `node --test` on a sample file, with the `spawnSync` form of pattern 4.
- No script test is skipped today, so the gate can start green.
- For the Vitest and Playwright JSON reports, copy `coverage.mjs`: find the file, check its shape, exit 2 when it is missing.
- The server side already does this, with `--fail-skips on` (`ci.yml` line 61).

### `tools/merge/merge-pull-request.mjs`

**Analog:** `tools/repo-settings/repo-settings.mjs`, structure and tests.

Everything from outside is passed in (lines 265-287):
```js
export function run(args, { gh, origin, log, error }) {
  try {
    const [mode = '--plan', ...rest] = args;
    if (rest.length > 0 || !Object.hasOwn(modes, mode)) {
      throw new Error('use one of --plan, --apply or --check, or no option');
    }
    return modes[mode]({ repo: originRepo(origin()), steps: plannedSteps(), gh, log, error });
  } catch (problem) {
    error(`repository settings could not run: ${problem.message}`);
    return 2;
  }
}
```

| Reuse | Lines | Note |
|---|---|---|
| `originRepo`, `readOrigin` | 21-38 | Exported. The address is never printed |
| `ghClient(execute)` | 58-82 | Exported. It works for REST, and for GraphQL with `('POST', 'graphql', { query, variables })` |
| `ask`, `read`, `said` | 84-98 | Not exported. Repeat or export |
| Unknown shape is an error | 138-150 | Same idea for refusal 15 |

Traps:
- **`ghClient` cannot run the merge.** Line 63 always puts `api` first. `gh pr merge` needs its own small function in the same form: argument list, new empty folder as `cwd`, `stdin` ignored, a timeout.
- `gh` starts in an empty folder, so it cannot guess the repo. Give `--repo` to `gh pr merge`.
- GraphQL answers 200 even with errors. Check `body.errors`.
- `run` is not async here. Asking for a number needs an async `run`, as in `package-age.mjs` line 243.
- **No analog for asking a question.** No script reads typed input. Pass in `ask` and `isTerminal`. In tests they are always fakes, so no test can wait for input.
- The template says that an item that does not apply is ticked "with a short reason beside it" (`.github/pull_request_template.md` line 11). So compare the start of each line, and allow text after it.

Tests to copy from `repo-settings.test.mjs`:
- **The guard, lines 11-27.** It ends the test at any try to start the real `gh`. Lines 229-239 test the guard itself.
- `fakeGitHub` with a table of answers and a list of calls, lines 174-185.
- `tool(args, ...)`, lines 187-193, which collects output, code and calls.
- One table of refusals, each with a change to a good sample and the expected text, lines 389-459. This fits GATE-05: one entry for each refusal.
- After each refusal, check that no merge call was made, as `writes` does in line 195.

## Pattern Assignments: changed scripts and settings

### `tools/gates/workflow-rules.mjs`

- Approved actions, lines 14-19. The key is the whole text before `@` (lines 185-186). So `github/codeql-action/init`, `/analyze` and `/upload-sarif` each need an entry with the same commit.
- `actionProblem` (lines 182-196) refuses `uses: ./...`. The call in line 262 passes no folder, and `checkWorkflow(name, text)` does not know which files exist. Give it that list.
- `docker run` lines: block text is skipped and not kept (`blockText`, lines 87-100, and line 124). One-line `run:` values are kept. The new check must read block text too, or a `run: |` step would hide an image.
- Line 187 names D-53 in its message. The new actions come from D-134 and D-136.

### `tools/gates/client-layout.mjs`

- `checkLayout(paths)` keeps only `src/` (line 60), and `sourceFiles` walks only `src` (lines 66-72). Add a second walk for style files.
- Skip `node_modules` while walking. `readdirSync` with `recursive: true` cannot skip a folder, and the install is large.
- The test at lines 142-149 expects one "empty or missing" finding when `src` is empty. Keep it.

### `tools/gates/project-settings.test.mjs`

For the Dependabot settings, copy the exact-lines form (lines 67-77). `linesOf` (line 7) drops empty lines. Compare the whole file, as there is no YAML reader.

### `tools/repo-settings/settings.json` and `repo-settings.mjs`

New entry for D-130, in the form of lines 2-12:
```json
  {
    "name": "Squash merges only, and merged branches are deleted",
    "method": "PATCH",
    "path": "",
    "body": {
```
- An empty `path` means the repo itself. `--check` then reads it from the first answer (line 228), so no code change is needed.
- `--apply` sends **every** setting again, not only the new one (lines 196-209). Tell the owner before it runs.

For D-139:
- `send` stops when the rule exists and differs (lines 172-185). The test at lines 358-367 holds this (D-65). Keep both. Add a new mode in line 263 instead of changing `--apply`.
- `readRules` (lines 138-150) gives the current rule with its id. `compare` (lines 106-120) gives the differences to show.
- The error text in line 269 and the test at lines 288-296 name the known options.
- Add `codeql result` to `ruleset.json` lines 25-28 only when `codeql.yml` is on `main`. Before that, `--check` would report a difference, and the rule would wait for a check that never comes.

## Pattern Assignments: workflows

### `.github/workflows/ci.yml`

| New part | Copy from |
|---|---|
| SQL Server for `browser` and `package` | Lines 19-37, whole block with the health check |
| Address and login of the database | Lines 65-68. The port is `job.services.sql.ports['1433']` |
| `browser` job | Lines 84-87, 104-105 and 115-126, moved out of `web` |
| `TZ: America/New_York` | Line 39 |
| `lighthouse` job | The same start as `browser`, then five runs |
| `package` job | Lines 145-152 for the order of client checks, build and restore |

- `web` must keep `playwright install` (line 115): the Vitest tests run in Chromium.
- `published-app` stays as it is, apart from its `if` and `needs`.

### `.github/workflows/codeql.yml`, `zap.yml`, `weekly.yml`

Copy the header and job form from pattern 6. The rest has no analog here: `schedule`, `workflow_call`, `matrix`, `docker run` and `security-events: write` are all new. Use Patterns 4, 5 and 7 of `02-RESEARCH.md`. Add each file to `expected` in `workflow-content.test.mjs`, with a few "refused" samples.

`contentOf` (lines 382-394) reads job settings without cutting versions. A local `uses:` has none, so it fits. A job with no `steps` gives an empty list.

### `.github/workflows/hygiene.yml`

One new step, `node --test tools/gates/project-settings.test.mjs`, in the form of line 60. It is safe there: that test needs no install.

## Pattern Assignments: client

### Vitest setup file

**Analog:** `olmcp.client/src/App.test.tsx` lines 7-19:
```ts
// The browser console must stay clean.
let consoleSpies: MockInstance[];

beforeEach(() => {
  consoleSpies = [vi.spyOn(console, 'error'), vi.spyOn(console, 'warn')];
});

afterEach(() => {
  for (const spy of consoleSpies) {
    expect(spy).not.toHaveBeenCalled();
  }
  vi.restoreAllMocks();
});
```
- Today only `error` and `warn` count. D-108 says any message, so add `log`, `info` and `debug`. First check that Vite and React print none of these in the test browser.
- Add `setupFiles` to `vite.config.ts` in the `test` block (lines 52-66), and the file to `include` in `tsconfig.json` line 19.
- The lint rule already allows `expect` in `afterEach` (`.oxlintrc.json` line 18).
- Prove it with a test that logs and is expected to fail. No such test exists for the client.

### `olmcp.client/playwright.config.ts`

- Values from the environment have a default (line 9): `` `https://127.0.0.1:${env.OLMCP_E2E_PORT ?? 7218}` ``. Do the same for the connection string (lines 48-50) and for the choice of browsers.
- `retries: 0` is line 23, `reporter: 'list'` is line 25. Keep `list` and add the JSON report.
- The two projects are in lines 27-33. The phone project uses `isMobile`.

### `/health` browser test

Copy `home.spec.ts` lines 78-82. Use `request`, not `page`: the watcher in lines 26-30 fails a test on any page answer of 400 or more, and the 503 case would trip it.
```ts
test('an unknown API address is not found', async ({ request }) => {
  const answer = await request.get('/api/no-such-address');

  expect(answer.status()).toBe(404);
});
```
The exact answers are in `OLMCP.Server.Tests/Health/HealthTests.cs` lines 21 and 47: `{"app":"ok","database":"unavailable"}` and `{"app":"ok","database":"ok"}`.

The two cases depend on whether a database is given. Do not use `test.skip` for the other case: D-84 will fail it. Choose the expected answer in the test.

### `olmcp.client/package.json`

Exact versions, sorted by name (lines 24-44). `graceful-fs` 4.2.11 is already fixed in `overrides` (lines 45-47). Keep it.

## Pattern Assignments: server

### `ParishClockTests.cs` (D-115)

Lines 81-90 today:
```csharp
await using var app = App(services => services.AddSingleton(new TimeZoneFinder(_ => null)));

var failure = Assert.Throws<InvalidOperationException>(() => app.CreateClient());
```
- Use the replacement in `02-RESEARCH.md`, Pattern 10. It needs `using Microsoft.Extensions.Logging;` and `using Serilog.Core;`.
- `CapturedLogs` (`OLMCP.Server.Tests/Support/CapturedLogs.cs` lines 12-21) keeps each entry with its level and error. `LogSetup.cs` lines 112-116 adds any sink that a test registers.
- The code supports the fix: `LogFailedStart` writes the entry in line 76 and closes the app in line 77.

### `BannedSymbols.txt`

Copy line 28, the closest entry:
```text
M:System.TimeProvider.GetLocalNow;It uses the server's zone. Use ParishClock.
```
The new one starts with `P:`. A use of a banned name fails the build (`Directory.Build.props` lines 14-20). No code uses `TimeProvider.LocalTimeZone` today.

## No Analog Found

Use `02-RESEARCH.md` for these.

| File | Role | Reason |
|---|---|---|
| `tools/gates/no-skips.mjs` | utility | No test reporter exists. Code is in the research |
| `.github/dependabot.yml` | config | No Dependabot file exists. Only its test has a pattern |
| `README.md` | docs | None exists. The owner approves the text. It needs the created and updated line |
| `LICENSE` | docs | None exists. The owner approves the text |

Parts with no analog inside files that have one:

| Part | In |
|---|---|
| Asking the owner to type a number or say yes | Merge script, D-139 step |
| Writing to the run page or a job output | `ci-mode.mjs`, `migration-script.mjs`, flaky test names |
| SARIF | `findings.mjs` |
| Advisory lookup | `runtime-packs.mjs` |
| gzip sizes and a Vite manifest | `size-budgets.mjs` |
| Writing a file that ships | `notices.mjs` |
| `schedule`, `workflow_call`, `docker run` | New workflows |

## Where the code adds to or differs from the research

Nothing in the code breaks the plan of the research. These points are missing there or need care:

1. **`ghClient` cannot call `gh pr merge`.** It only does `gh api`. The research says that the thin part calls `gh` through it.
2. **The two-digit ruling form is in two places:** `package-age.mjs` line 46 and `package-age.test.mjs` line 127. The research names only the first.
3. **One more setting moves the rule** from position 9 to 10 in `repo-settings.test.mjs` line 308.
4. **`upload-artifact` is the sample of a refused action** in `workflow-rules.test.mjs` line 148.
5. **Each part of the CodeQL action needs its own entry** in the approved list.
6. **`workflow-rules.mjs` throws block text away,** so the `docker run` check is more than one more line.
7. **`main.test.tsx` line 19 clears the page.** Only the spies may move to the setup file.
8. **The console spies watch only `error` and `warn`.** D-108 is wider than moving them.
9. **The template lets a ticked line carry a reason,** so the merge script cannot ask for an exact line there. The three Dependabot lines are exact (D-143).
10. **`--apply` sends all settings again,** not only the new one.

## Metadata

**Search scope:** `tools/`, `.github/`, `OLMCP.Server/`, `OLMCP.Server.Tests/`, `olmcp.client/`, and the settings files in the root
**Not done:** no test, build, app or container was run. Nothing was committed
**Pattern extraction date:** 2026-12-24

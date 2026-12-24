// What the two workflows must keep. A weaker copy of either one must fail here.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const folder = new URL('../../.github/workflows/', import.meta.url);
const read = (name) => readFileSync(new URL(name, folder), 'utf8').replaceAll('\r\n', '\n');
const ci = read('ci.yml');
const hygiene = read('hygiene.yml');

const inClient = (command) => `run: ${command} working-directory: olmcp.client`;
const serverTests = 'dotnet test --project OLMCP.Server.Tests/OLMCP.Server.Tests.csproj --no-build -c Release';
const leftInPlace = 'OLMCP.Server.Tests.Data.TestDatabaseTests.WhatTheCleanUpLeftInPlaceIsNamedForTheOwner';

const readOnly = ['contents: read'];
const expected = {
  'ci.yml': {
    types: '[opened, synchronize, reopened, ready_for_review]',
    jobs: {
      server: {
        permissions: readOnly,
        settings: ['TZ: America/New_York'],
        steps: [
          'run: node tools/gates/package-age.mjs',
          'run: dotnet restore OLMCP.Server.Tests/OLMCP.Server.Tests.csproj --locked-mode',
          'run: node tools/gates/nuget-licenses.mjs',
          'run: dotnet build OLMCP.Server.Tests/OLMCP.Server.Tests.csproj --no-restore -c Release',
          `run: >- ${serverTests} --minimum-expected-tests 1 --fail-skips on --filter-not-trait "Category=Published" --filter-not-method ${leftInPlace} --coverlet --results-directory TestResults/coverage`,
          `run: >- ${serverTests} --filter-method ${leftInPlace}`,
          'run: node tools/gates/coverage.mjs TestResults/coverage',
        ],
      },
      web: {
        permissions: readOnly,
        settings: ['RestoreLockedMode: "true"'],
        steps: [
          'run: node --test "tools/**/*.test.mjs"',
          'run: node tools/gates/licenses.mjs',
          'run: node tools/gates/package-age.mjs',
          'run: node tools/gates/client-layout.mjs',
          inClient('npm ci'),
          'run: node tools/gates/licenses.mjs --installed',
          inClient('npm audit'),
          inClient('npm run typecheck'),
          inClient('npm run lint'),
          inClient('npm run format:check'),
          inClient('npm run test:coverage'),
          inClient('npm run build'),
          'run: dotnet build OLMCP.Server/OLMCP.Server.csproj --no-restore -c Release',
          inClient('npm run e2e'),
        ],
      },
      'published-app': {
        permissions: readOnly,
        settings: [],
        steps: [
          'run: node tools/gates/licenses.mjs',
          'run: node tools/gates/package-age.mjs',
          `run: >- ${serverTests} --filter-trait "Category=Published" --fail-skips on --minimum-expected-tests 1`,
        ],
      },
      'gate-result': {
        permissions: '{}',
        settings: ['if: ${{ always() }}', 'needs: [server, web, published-app]'],
        steps: [
          `env: RESULTS: \${{ join(needs.*.result, ' ') }} run: | echo "$RESULTS" for result in $RESULTS; do [ "$result" = "success" ] || exit 1 done`,
        ],
      },
    },
  },
  'hygiene.yml': {
    types: '[opened, synchronize, reopened, ready_for_review, edited]',
    jobs: {
      hygiene: {
        permissions: readOnly,
        settings: [
          "BASE_SHA: ${{ github.event_name == 'pull_request' && github.event.pull_request.base.sha || github.event.before }}",
          "HEAD_SHA: ${{ github.event_name == 'pull_request' && github.event.pull_request.head.sha || github.event.after }}",
        ],
        steps: [
          'run: bash tools/get-tools.sh gitleaks betterleaks actionlint zizmor',
          String.raw`run: | found="$(find . -path ./.git -prune -o \( -name .gitleaksignore -o -name .betterleaksignore -o -name .gitleaks.toml -o -name .betterleaks.toml \) -print)" if [ -n "$found" ]; then printf 'Remove these, they can hide a secret:\n%s\n' "$found" exit 1 fi`,
          'run: node tools/gates/hidden-files.mjs --range',
          String.raw`run: | range=("$BASE_SHA..$HEAD_SHA") if [[ "$BASE_SHA" =~ ^0+$ ]]; then range=(--full-history --all); fi git rev-list --count "${'$'}{range[@]}" for scanner in gitleaks betterleaks; do "tools/bin/$scanner" git --redact --ignore-gitleaks-allow --verbose --no-banner --no-color \ --log-opts="--diff-merges=first-parent ${'$'}{range[*]}" . done`,
          'run: node tools/gates/scan-text.mjs --range gitleaks betterleaks',
          'env: PR_TITLE: ${{ github.event.pull_request.title }} run: | [ "$GITHUB_EVENT_NAME" = "pull_request" ] || unset PR_TITLE node tools/gates/commit-titles.mjs',
          'run: node tools/gates/workflow-rules.mjs',
          'run: tools/bin/actionlint',
          'run: tools/bin/zizmor --offline .github/workflows',
        ],
      },
    },
  },
};

const head = (name, types) => `on:
  pull_request:
    branches: [main]
    types: ${types}
  push:
    branches: [main]
permissions: {}
concurrency:
  group: ${name}-\${{ github.event_name == 'pull_request' && github.event.pull_request.number || github.sha }}
  cancel-in-progress: \${{ github.event_name == 'pull_request' }}`;

const withoutComments = (text) => text.split('\n').filter((line) => !/^\s*(#.*)?$/.test(line));

// The lines below each key at this column.
function blocks(lines, column) {
  const found = new Map();
  let current;
  for (const line of lines) {
    const key = new RegExp(`^ {${column}}([\\w-]+):`).exec(line)?.[1];
    if (key) found.set(key, (current = []));
    current?.push(line);
  }
  return found;
}

const joined = (lines) => lines.map((line) => line.trim()).join(' ');

// One text for each step, without its name.
function stepsOf(lines) {
  const steps = [];
  for (const line of lines.slice(1)) {
    if (line.startsWith('      - ')) steps.push([]);
    steps.at(-1).push(line.replace(/^ {6}- /, '        '));
  }
  return steps.map((step) => step.filter((line) => !/^ {8}name:/.test(line)));
}

function problems(name, text) {
  const { types, jobs } = expected[name];
  const lines = withoutComments(text);
  const found = [];
  const top = blocks(lines, 0);
  const actualHead = [...top].filter(([key]) => key !== 'name' && key !== 'jobs').flatMap(([, block]) => block);
  if (actualHead.join('\n') !== head(name.replace('.yml', ''), types)) found.push('triggers, permissions or concurrency');
  if (/\bsecrets\b/i.test(lines.join('\n'))) found.push('a stored secret');
  if (lines.some((line) => /^\s*(- )?(shell|defaults):/.test(line))) found.push('another shell');

  const actualJobs = blocks((top.get('jobs') ?? []).slice(1), 2);
  if ([...actualJobs.keys()].join() !== Object.keys(jobs).join()) found.push('the list of jobs');
  for (const [id, job] of Object.entries(jobs)) {
    const parts = blocks((actualJobs.get(id) ?? []).slice(1), 4);
    const permissions = parts.get('permissions') ?? [];
    const wanted = Array.isArray(job.permissions)
      ? ['permissions:', ...job.permissions]
      : [`permissions: ${job.permissions}`];
    if (permissions.map((line) => line.trim()).join('\n') !== wanted.join('\n')) found.push(`${id}: permissions`);
    if (parts.has('if') && !job.settings.includes(parts.get('if')[0].trim())) found.push(`${id}: a condition`);

    const settings = [...parts].filter(([key]) => key !== 'steps').flatMap(([, block]) => block.map((line) => line.trim()));
    for (const setting of job.settings) if (!settings.includes(setting)) found.push(`${id}: ${setting}`);

    const steps = stepsOf(parts.get('steps') ?? ['']);
    // Test steps also name their database, which no rule here depends on.
    const texts = steps.map((step) => joined(step).replace(/ env: TestSql__.*$/, ''));
    for (const step of job.steps) if (!texts.includes(step)) found.push(`${id}: ${step}`);
    for (const step of steps) {
      const condition = step.find((line) => /^ {8}if:/.test(line))?.trim();
      const isReview = step.some((line) => line.includes('uses: actions/dependency-review-action@'));
      if (condition && !(isReview && condition === "if: github.event_name == 'pull_request'")) {
        found.push(`${id}: a step with a condition`);
      }
    }
  }

  if (name === 'hygiene.yml') {
    for (const setting of [
      'fail-on-severity: low',
      'fail-on-scopes: runtime, development, unknown',
      'allow-licenses: MIT, Apache-2.0, BSD-2-Clause, BSD-3-Clause, ISC, 0BSD',
    ]) {
      if (!lines.some((line) => line.trim() === setting)) found.push(`dependency review: ${setting}`);
    }
    if (!/uses: actions\/dependency-review-action@/.test(lines.join('\n'))) found.push('dependency review');
  }
  return found;
}

test('both workflows keep every setting and step on the list', () => {
  assert.deepEqual(problems('ci.yml', ci), []);
  assert.deepEqual(problems('hygiene.yml', hygiene), []);
});

test('no workflow uses a stored secret', () => {
  const names = readdirSync(folder);
  assert.ok(names.length >= 2);
  for (const name of names) assert.doesNotMatch(withoutComments(read(name)).join('\n'), /\bsecrets\b/i, name);
});

for (const [what, name, from, to] of [
  ['a path filter', 'ci.yml', '    branches: [main]\n    types', '    branches: [main]\n    paths: [src]\n    types'],
  ['no push trigger', 'ci.yml', '  push:\n    branches: [main]\n', ''],
  ['no push trigger', 'hygiene.yml', '  push:\n    branches: [main]\n', ''],
  ['runs on main that stop each other', 'ci.yml', /cancel-in-progress: .*/, 'cancel-in-progress: true'],
  ['a job that may write', 'ci.yml', 'contents: read', 'contents: write'],
  ['one more permission', 'hygiene.yml', 'contents: read', 'contents: read\n      issues: write'],
  ['a gate result that always passes', 'ci.yml', /run: \|\n +echo "\$RESULTS"[\s\S]*done/, 'run: "true"'],
  ['a gate result step with a condition', 'ci.yml', '      - name: Every job must succeed\n', '      - name: Every job must succeed\n        if: false\n'],
  ['a gate result that skips a job', 'ci.yml', 'needs: [server, web, published-app]', 'needs: [server, web]'],
  ['no time zone', 'ci.yml', '      TZ: America/New_York\n', ''],
  ['tests that may skip', 'ci.yml', '--minimum-expected-tests 1 --fail-skips on', '--minimum-expected-tests 1'],
  ['a check that cannot fail', 'ci.yml', 'run: npm audit', 'run: npm audit || true'],
  ['a step in a comment', 'ci.yml', '      - run: npm run lint\n        working-directory: olmcp.client\n', '      # - run: npm run lint\n'],
  ['a step with a condition', 'ci.yml', '- run: npm run e2e\n', '- run: npm run e2e\n        if: false\n'],
  ['a job with a condition', 'hygiene.yml', '  hygiene:\n', '  hygiene:\n    if: false\n'],
  ['another shell', 'hygiene.yml', '  hygiene:\n', '  hygiene:\n    defaults:\n      run:\n        shell: "true {0}"\n'],
  ['no zizmor step', 'hygiene.yml', /      - run: tools\/bin\/zizmor.*\n/, ''],
  ['only one scanner', 'hygiene.yml', 'for scanner in gitleaks betterleaks', 'for scanner in betterleaks'],
  ['no scan of every file', 'hygiene.yml', /      - run: node tools\/gates\/scan-text.*\n/, ''],
  ['one more license', 'hygiene.yml', 'ISC, 0BSD', 'ISC, 0BSD, GPL-3.0'],
  ['no dependency review', 'hygiene.yml', /        uses: actions\/dependency-review.*\n/, ''],
  ['a stored secret', 'ci.yml', '      TZ: America/New_York\n', '      TZ: America/New_York\n      KEY: ${{ secrets.KEY }}\n'],
]) {
  test(`${name} with ${what} is refused`, () => {
    const original = name === 'ci.yml' ? ci : hygiene;
    const changed = original.replace(from, () => to);
    assert.notEqual(changed, original, 'the sample no longer matches the workflow');
    assert.notDeepEqual(problems(name, changed), []);
  });
}

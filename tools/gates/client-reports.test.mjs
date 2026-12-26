import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { flakyTests, playwrightProblems, run, vitestProblems } from './client-reports.mjs';

const script = fileURLToPath(new URL('./client-reports.mjs', import.meta.url));
const hidden = 'must-not-be-printed';

// The parts of a Vitest JSON report that are read, and one more.
const client = (changes) => ({
  numTotalTests: 3,
  numPendingTests: 0,
  numTodoTests: 0,
  numPendingTestSuites: 0,
  testResults: [{ name: hidden }],
  ...changes,
});

// One browser test of a Playwright JSON report.
const spec = (title, status = 'expected', { project = 'desktop', expectedStatus = 'passed', results } = {}) => ({
  title,
  tests: [
    {
      projectName: project,
      expectedStatus,
      status,
      results: (results ?? (status === 'flaky' ? ['failed', 'passed'] : ['passed'])).map((each) => ({ status: each })),
    },
  ],
});

// The counts are those of the tests, unless they are changed. The second list is in a group inside a group.
function browser({ top = [spec('loads')], nested = [], stats } = {}) {
  const counts = { expected: 0, unexpected: 0, flaky: 0, skipped: 0 };
  for (const { tests } of [...top, ...nested]) counts[tests[0].status] += 1;
  return {
    config: { rootDir: hidden },
    suites: [{ title: 'home.spec.ts', specs: top, suites: [{ title: 'outer', suites: [{ title: 'inner', specs: nested }] }] }],
    stats: { ...counts, ...stats },
  };
}

async function folder(t) {
  const dir = await mkdtemp(join(tmpdir(), 'olmcp-reports-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return dir;
}

// A text report is written as it is. Without a report there is no file.
async function fileOf(t, report) {
  const file = join(await folder(t), 'report.json');
  if (report !== undefined) await writeFile(file, typeof report === 'string' ? report : JSON.stringify(report));
  return file;
}

function judge(args, env = {}) {
  const lines = [];
  const status = run(args, { env, log: (line) => lines.push(line), report: (line) => lines.push(line) });
  return { status, output: lines.join('\n') };
}

const judgeReport = async (t, form, report, env) => judge([form, await fileOf(t, report)], env);

test('client tests that all ran pass', async (t) => {
  assert.deepEqual(vitestProblems(client()), []);
  assert.deepEqual(await judgeReport(t, 'vitest', client()), { status: 0, output: '' });
});

for (const [what, changes, finding] of [
  ['no client test', { numTotalTests: 0 }, 'no client test ran'],
  ['a skipped client test', { numPendingTests: 1 }, 'skipped client tests: 1'],
  ['a client test still to do', { numTodoTests: 2 }, 'client tests still to do: 2'],
  ['a client test group still to do', { numPendingTestSuites: 1 }, 'client test groups still to do: 1'],
]) {
  test(`${what} is a finding`, async (t) => {
    assert.deepEqual(vitestProblems(client(changes)), [finding]);
    assert.deepEqual(await judgeReport(t, 'vitest', client(changes)), { status: 1, output: finding });
  });
}

test('a group and a test still to do are both printed', async (t) => {
  const report = client({ numTodoTests: 1, numPendingTestSuites: 1 });

  assert.deepEqual(await judgeReport(t, 'vitest', report), {
    status: 1,
    output: 'client tests still to do: 1\nclient test groups still to do: 1',
  });
});

test('browser tests that all passed at once pass', async (t) => {
  const report = browser({ nested: [spec('inside a group')] });

  assert.deepEqual(playwrightProblems(report), []);
  assert.deepEqual(flakyTests(report), []);
  assert.deepEqual(await judgeReport(t, 'playwright', report), { status: 0, output: '' });
});

for (const [what, changes, finding] of [
  ['no browser test', { top: [] }, 'no browser test ran'],
  ['a skipped browser test', { nested: [spec('later', 'skipped')] }, 'skipped browser tests: 1'],
  ['a failed browser test', { nested: [spec('broken', 'unexpected')] }, 'failed browser tests: 1'],
]) {
  test(`${what} is a finding`, async (t) => {
    assert.deepEqual(playwrightProblems(browser(changes)), [finding]);
    assert.deepEqual(await judgeReport(t, 'playwright', browser(changes)), { status: 1, output: finding });
  });
}

test('a flaky test passes and is named, also when it is inside a group', async (t) => {
  const report = browser({ top: [spec('first', 'flaky', { project: 'phone' })], nested: [spec('second', 'flaky')] });
  const page = join(await folder(t), 'summary.md');
  await writeFile(page, 'already there\n');
  const list = '- project `"phone"`, title `"first"`\n- project `"desktop"`, title `"second"`';

  assert.deepEqual(flakyTests(report), [
    { project: 'phone', title: 'first', passed: true },
    { project: 'desktop', title: 'second', passed: true },
  ]);
  assert.deepEqual(await judgeReport(t, 'playwright', report, { GITHUB_STEP_SUMMARY: page }), {
    status: 0,
    output: list,
  });
  assert.equal(
    await readFile(page, 'utf8'),
    `already there\n\nBrowser tests that passed only on the second try:\n\n${list}\n\nAdd each one to the backlog.\n`,
  );
});

test('a flaky test is named also when another test failed', async (t) => {
  const report = browser({ top: [spec('shaky', 'flaky')], nested: [spec('broken', 'unexpected')] });
  const page = join(await folder(t), 'summary.md');
  const list = '- project `"desktop"`, title `"shaky"`';

  const result = await judgeReport(t, 'playwright', report, { GITHUB_STEP_SUMMARY: page });

  assert.deepEqual(result, { status: 1, output: `${list}\nfailed browser tests: 1` });
  assert.ok((await readFile(page, 'utf8')).includes(list));
});

test('a title cannot leave its code span on the run page', async (t) => {
  const report = browser({ top: [spec('a ` and ``two``\n\n| [x](y) |\u2028end', 'flaky')] });
  const page = join(await folder(t), 'summary.md');

  const result = await judgeReport(t, 'playwright', report, { GITHUB_STEP_SUMMARY: page });

  const line = '- project `"desktop"`, title ```"a ` and ``two``\\n\\n| [x](y) |?end"```';
  assert.deepEqual(result, { status: 0, output: line });
  assert.equal((await readFile(page, 'utf8')).split('\n')[3], line);
});

test('a test that failed and was then skipped does not pass', async (t) => {
  // Playwright counts this one as flaky, and test.skip() on the second try makes "skipped" the expected result.
  const gaveUp = { expectedStatus: 'skipped', results: ['failed', 'skipped'] };
  const report = browser({ nested: [spec('gave up', 'flaky', gaveUp)] });
  const finding = 'did not pass on its second try: project `"desktop"`, title `"gave up"`';

  assert.deepEqual(flakyTests(report), [{ project: 'desktop', title: 'gave up', passed: false }]);
  assert.deepEqual(playwrightProblems(report), [finding]);
  assert.deepEqual(await judgeReport(t, 'playwright', report), { status: 1, output: finding });
});

for (const [form, what, report] of [
  ['vitest', 'a report without a number', client({ numTotalTests: undefined })],
  ['vitest', 'a negative number', client({ numPendingTests: -1 })],
  ['vitest', 'a number written as text', client({ numTodoTests: '0' })],
  ['vitest', 'a report without the number of groups', client({ numPendingTestSuites: undefined })],
  ['vitest', 'a negative number of groups', client({ numPendingTestSuites: -1 })],
  ['vitest', 'a number of groups written as text', client({ numPendingTestSuites: '0' })],
  ['vitest', 'an empty report', 'null'],
  ['vitest', 'broken JSON', `{"${hidden}": `],
  ['vitest', 'a missing file', undefined],
  ['playwright', 'a report without a number', browser({ stats: { skipped: undefined } })],
  ['playwright', 'a negative number', browser({ stats: { unexpected: -1 } })],
  ['playwright', 'half a test', browser({ stats: { expected: 1.5 } })],
  ['playwright', 'more flaky tests counted than listed', browser({ stats: { flaky: 1 } })],
  [
    'playwright',
    'fewer flaky tests counted than listed',
    browser({ nested: [spec('uncounted', 'flaky')], stats: { flaky: 0 } }),
  ],
  ['playwright', 'a report without a list of tests', { stats: { expected: 1, unexpected: 0, flaky: 0, skipped: 0 } }],
  ['playwright', 'broken JSON', `{"${hidden}": `],
  ['playwright', 'a missing file', undefined],
]) {
  test(`${form} cannot judge ${what}`, async (t) => {
    const result = await judgeReport(t, form, report);

    assert.equal(result.status, 2, result.output);
    assert.match(result.output, /^test report check could not run: /);
    assert.doesNotMatch(result.output, new RegExp(`${hidden}|olmcp-reports-`));
  });
}

test('an unknown form or no file name cannot be judged', async (t) => {
  const file = await fileOf(t, client());

  for (const args of [[], ['vitest'], ['jest', file], ['toString', file]]) {
    assert.equal(judge(args).status, 2, args.join(' '));
  }
});

test('the script ends with the exit code of the check', async (t) => {
  for (const [report, status] of [
    [client(), 0],
    [client({ numPendingTests: 1 }), 1],
    [undefined, 2],
  ]) {
    const result = spawnSync(process.execPath, [script, 'vitest', await fileOf(t, report)], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 60_000,
    });

    assert.equal(result.status, status, result.stderr);
  }
});

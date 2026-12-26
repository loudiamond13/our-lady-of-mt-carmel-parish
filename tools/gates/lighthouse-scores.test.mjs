import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { checkScores, run } from './lighthouse-scores.mjs';

const script = fileURLToPath(new URL('./lighthouse-scores.mjs', import.meta.url));
const address = 'https://127.0.0.1:7218/';
const hidden = 'must-not-be-printed';

// One good report. The changes replace a score, or a part of the report.
function good({ performance = 1, accessibility = 1, bestPractices = 1, seo = 1, ...parts } = {}) {
  return {
    finalDisplayedUrl: address,
    configSettings: { formFactor: 'mobile' },
    categories: {
      performance: { score: performance },
      accessibility: { score: accessibility },
      'best-practices': { score: bestPractices },
      seo: { score: seo },
    },
    audits: { sample: { title: hidden } },
    ...parts,
  };
}

const five = (changes) => Array.from({ length: 5 }, () => good(changes));
// Four good reports and one with the changes, at the given place.
const oneOfFive = (changes, at = 2) => five().toSpliced(at, 1, good(changes));
const performances = (...scores) => scores.map((performance) => good({ performance }));

// A text report is written as it is.
async function folderOf(t, reports) {
  const folder = await mkdtemp(join(tmpdir(), 'olmcp-lighthouse-'));
  t.after(() => rm(folder, { recursive: true, force: true }));
  for (const [at, report] of reports.entries()) {
    const text = typeof report === 'string' ? report : JSON.stringify(report);
    await writeFile(join(folder, `run-${at + 1}.json`), text);
  }
  return folder;
}

function judge(args, env = {}) {
  const lines = [];
  const status = run(args, { env, log: (line) => lines.push(line), report: (line) => lines.push(line) });
  return { status, output: lines.join('\n') };
}

const judgeReports = async (t, reports, env) => judge([await folderOf(t, reports), address], env);

test('the middle of five decides performance, in any order', async (t) => {
  for (const scores of [
    [0.1, 0.2, 0.9, 0.95, 1],
    [1, 0.95, 0.9, 0.2, 0.1],
    [0.9, 0.1, 1, 0.2, 0.95],
  ]) {
    const result = await judgeReports(t, performances(...scores));

    assert.equal(result.status, 0, result.output);
    assert.match(result.output, /Performance, middle \| 90 \| 90 /);
  }
});

test('a middle performance score of 89 fails, in any order', async (t) => {
  for (const scores of [
    [0.1, 0.2, 0.89, 0.95, 1],
    [1, 0.89, 0.2, 0.95, 0.1],
  ]) {
    const result = await judgeReports(t, performances(...scores));

    assert.equal(result.status, 1, result.output);
    assert.match(result.output, /Performance, middle \| 89 \| 90 /);
    assert.match(result.output, /performance is under the limit/);
  }
});

test('the other scores hold at their limits', async (t) => {
  const result = await judgeReports(t, five({ accessibility: 1, bestPractices: 0.95, seo: 0.95 }));

  assert.equal(result.status, 0, result.output);
});

test('one run under a limit fails, also when the other four are 100', async (t) => {
  for (const [changes, finding] of [
    [{ accessibility: 0.99 }, 'accessibility is under the limit'],
    [{ bestPractices: 0.94 }, 'best-practices is under the limit'],
    [{ seo: 0.94 }, 'seo is under the limit'],
  ]) {
    for (const at of [0, 4]) {
      const { findings } = checkScores(oneOfFive(changes, at), address);

      assert.deepEqual(findings, [finding]);
    }
    const result = await judgeReports(t, oneOfFive(changes));
    assert.equal(result.status, 1, result.output);
  }
});

test('the scores print as whole numbers rounded down', async (t) => {
  const reports = performances(0.57, 0.999, 0.9, 0.905, 0.58);
  Object.assign(reports[1].categories, {
    accessibility: { score: 0.999 },
    'best-practices': { score: 0.959 },
    seo: { score: 0.29 },
  });

  const result = await judgeReports(t, reports);

  assert.equal(result.status, 1, result.output);
  assert.match(result.output, /Performance, five runs \| 57, 99, 90, 90, 58 /);
  assert.match(result.output, /Performance, middle \| 90 \| 90 /);
  assert.match(result.output, /Accessibility, lowest \| 99 \| 100 /);
  assert.match(result.output, /Best practices, lowest \| 95 \| 95 /);
  assert.match(result.output, /SEO, lowest \| 29 \| 95 /);
});

test('the table is added to the run page', async (t) => {
  const folder = await folderOf(t, five({ performance: 0.93 }));
  const summary = join(folder, 'summary.md');
  await writeFile(summary, 'before\n');

  const result = judge([folder, address], { GITHUB_STEP_SUMMARY: summary });
  const written = await readFile(summary, 'utf8');

  assert.equal(result.status, 0, result.output);
  assert.ok(written.startsWith('before\n'), written);
  assert.ok(written.includes('| Performance, five runs | 93, 93, 93, 93, 93 '), written);
  assert.ok(written.includes(result.output), written);
  assert.ok(!written.includes(hidden), written);
});

test('a run page that cannot be written ends with 2, and no path is printed', async (t) => {
  const folder = await folderOf(t, five());

  const result = judge([folder, address], { GITHUB_STEP_SUMMARY: join(folder, 'gone', 'summary.md') });

  assert.equal(result.status, 2, result.output);
  assert.match(result.output, /score check could not run: ENOENT/);
  assert.ok(!result.output.includes(folder), result.output);
});

test('no other part of a report is printed', async (t) => {
  const cases = [
    five(),
    oneOfFive({ accessibility: 0.5 }),
    oneOfFive({ runtimeError: { code: hidden, message: hidden } }),
    oneOfFive({ finalDisplayedUrl: `https://127.0.0.1:7218/${hidden}` }),
    oneOfFive({ seo: hidden }),
    five().toSpliced(2, 1, `${hidden} {`),
  ];
  for (const reports of cases) {
    const result = await judgeReports(t, reports);

    assert.ok(result.output.length > 0);
    assert.ok(!result.output.includes(hidden), result.output);
  }
});

async function cannotRun(t, reports, reason) {
  const result = await judgeReports(t, reports);

  assert.equal(result.status, 2, result.output);
  assert.match(result.output, /score check could not run/);
  assert.match(result.output, reason);
}

test('four, six or no reports cannot be judged', async (t) => {
  for (const reports of [five().slice(1), [...five(), good()], []]) {
    await cannotRun(t, reports, new RegExp(`expected 5 reports, found ${reports.length}`));
  }
});

test('every .json file counts as a report, and no other file does', async (t) => {
  const folder = await folderOf(t, five());
  await writeFile(join(folder, 'run-1.html'), 'x');

  assert.equal(judge([folder, address]).status, 0);

  await writeFile(join(folder, 'old.JSON'), JSON.stringify(good()));
  assert.equal(judge([folder, address]).status, 2);
});

test('a file that is not JSON cannot be judged', async (t) => {
  await cannotRun(t, five().toSpliced(2, 1, '{"categories": '), /run-3\.json is not valid JSON/);
});

test('a report with a runtime error cannot be judged', async (t) => {
  await cannotRun(t, oneOfFive({ runtimeError: { code: 'NO_FCP' } }), /report 3 has a runtime error/);
});

test('a score that is missing or not a number from 0 to 1 cannot be judged', async (t) => {
  for (const score of [null, '1', -0.01, 1.01, 100, true]) {
    await cannotRun(t, oneOfFive({ performance: score }), /report 3 has no usable performance score/);
  }
  for (const name of ['performance', 'accessibility', 'best-practices', 'seo']) {
    const gone = oneOfFive({});
    delete gone[2].categories[name];
    await cannotRun(t, gone, new RegExp(`report 3 has no usable ${name} score`));

    const empty = oneOfFive({});
    empty[2].categories[name] = {};
    await cannotRun(t, empty, new RegExp(`report 3 has no usable ${name} score`));
  }
  for (const report of ['null', '[]', '5', '{}']) {
    await cannotRun(t, five().toSpliced(2, 1, report), /report 3/);
  }
});

test('a report of another address cannot be judged', async (t) => {
  for (const finalDisplayedUrl of [
    'https://127.0.0.1:7218/error',
    'https://127.0.0.1:7218',
    'http://127.0.0.1:7218/',
    'chrome-error://chromewebdata/',
    undefined,
  ]) {
    await cannotRun(t, oneOfFive({ finalDisplayedUrl }), /report 3 is not of the address asked for/);
  }
});

test('a report that is not a mobile run cannot be judged, and its value is not printed', async (t) => {
  for (const configSettings of [
    { formFactor: 'desktop' },
    { formFactor: 'Mobile' },
    { formFactor: ['mobile'] },
    { formFactor: hidden },
    { formFactor: null },
    {},
    null,
    undefined,
  ]) {
    const result = await judgeReports(t, oneOfFive({ configSettings }));

    assert.equal(result.status, 2, `${JSON.stringify(configSettings)} ${result.output}`);
    assert.equal(result.output, 'score check could not run: report 3 is not a mobile run');
  }
});

test('a runtime error or another address is told first', async (t) => {
  const configSettings = { formFactor: 'desktop' };

  await cannotRun(t, oneOfFive({ configSettings, runtimeError: { code: 'NO_FCP' } }), /report 3 has a runtime error/);
  await cannotRun(t, oneOfFive({ configSettings, finalDisplayedUrl: 'x' }), /report 3 is not of the address/);
});

test('a missing argument or folder cannot be judged', async (t) => {
  const folder = await folderOf(t, five());

  for (const args of [[], [folder]]) {
    const result = judge(args);

    assert.equal(result.status, 2, result.output);
    assert.match(result.output, /give the report folder and the address/);
  }
  const result = judge([join(folder, 'gone'), address]);
  assert.equal(result.status, 2, result.output);
  assert.match(result.output, /the report folder is missing or cannot be read/);
});

test('the command ends with the status of the check', async (t) => {
  // An empty value, so a run in CI does not write to the real run page.
  const command = (...args) =>
    spawnSync(process.execPath, [script, ...args], {
      encoding: 'utf8',
      env: { ...process.env, GITHUB_STEP_SUMMARY: '' },
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 60_000,
    }).status;

  assert.equal(command(await folderOf(t, five()), address), 0);
  assert.equal(command(await folderOf(t, five({ seo: 0.5 })), address), 1);
  assert.equal(command(), 2);
});

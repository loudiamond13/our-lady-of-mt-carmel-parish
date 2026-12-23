import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('./coverage.mjs', import.meta.url));
// The name coverlet gives its report.
const reportName = 'coverage.cobertura.230126010203004.xml';

const line = (number, hits, branch) =>
  branch
    ? `<line number="${number}" hits="${hits}" branch="True" condition-coverage="50% (${branch[0]}/${branch[1]})">` +
      '<conditions><condition number="0" type="jump" coverage="50%" /></conditions></line>'
    : `<line number="${number}" hits="${hits}" branch="False" />`;

// Coverlet lists each line twice: under its method and under its class.
function packageXml(name, { lines: [covered, valid], branches: [coveredBranches, validBranches] }) {
  const rows = Array.from({ length: valid }, (_, index) =>
    line(
      index + 1,
      index < covered ? 3 : 0,
      index === 0 && validBranches > 0 ? [coveredBranches, validBranches] : undefined,
    ),
  ).join('\n');
  return `<package name="${name}" line-rate="1" branch-rate="1" complexity="1">
    <classes><class name="Sample" filename="Sample.cs" line-rate="1" branch-rate="1" complexity="1">
      <methods><method name="Run" signature="()"><lines>${rows}</lines></method></methods>
      <lines>${rows}</lines>
    </class></classes>
  </package>`;
}

const report = (...packages) => `<?xml version="1.0" encoding="utf-8"?>
<coverage line-rate="1" branch-rate="1" version="1.9" timestamp="1">
  <sources />
  <packages>${packages.join('\n')}</packages>
</coverage>
`;

const server = (lines, branches) => packageXml('OLMCP.Server', { lines, branches });
const full = { lines: [10, 10], branches: [2, 2] };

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

test('exactly 90 percent of lines and 85 percent of branches passes', async (t) => {
  const result = await check(t, { [reportName]: report(server([90, 100], [17, 20])) });

  assert.equal(result.status, 0, result.output);
  assert.match(result.output, /lines: 90 of 100 \(90%\), limit 90%/);
  assert.match(result.output, /branches: 17 of 20 \(85%\), limit 85%/);
});

test('one line less than the limit fails', async (t) => {
  const result = await check(t, { [reportName]: report(server([89, 100], [17, 20])) });

  assert.equal(result.status, 1, result.output);
  assert.match(result.output, /lines: 89 of 100 \(89%\), limit 90%/);
  assert.match(result.output, /lines are under the limit/);
});

test('one branch less than the limit fails', async (t) => {
  const result = await check(t, { [reportName]: report(server([90, 100], [16, 20])) });

  assert.equal(result.status, 1, result.output);
  assert.match(result.output, /branches: 16 of 20 \(80%\), limit 85%/);
  assert.match(result.output, /branches are under the limit/);
});

test('a number just under the limit is not rounded up', async (t) => {
  const result = await check(t, { [reportName]: report(server([8999, 10000], [1, 1])) });

  assert.equal(result.status, 1, result.output);
  assert.match(result.output, /\(89\.99%\)/);
});

test('only the server package counts', async (t) => {
  const result = await check(t, {
    [reportName]: report(
      server([50, 100], [1, 2]),
      packageXml('OLMCP.Server.Tests', { lines: [1000, 1000], branches: [100, 100] }),
    ),
  });

  assert.equal(result.status, 1, result.output);
  assert.match(result.output, /lines: 50 of 100 /);
  assert.match(result.output, /branches: 1 of 2 /);
});

test('a report with no branch points meets the branch limit and says so', async (t) => {
  const result = await check(t, { [reportName]: report(server([10, 10], [0, 0])) });

  assert.equal(result.status, 0, result.output);
  assert.match(result.output, /branches: 0 of 0 /);
});

test('a report with no server lines fails', async (t) => {
  const result = await check(t, { [reportName]: report(server([0, 0], [0, 0])) });

  assert.equal(result.status, 2, result.output);
  assert.match(result.output, /no lines/);
});

test('a report without the server package fails', async (t) => {
  for (const content of [report(), report(packageXml('OLMCP.Server.Tests', full))]) {
    const result = await check(t, { [reportName]: content });

    assert.equal(result.status, 2, result.output);
    assert.match(result.output, /no OLMCP\.Server package/);
  }
});

test('a folder with no report fails', async (t) => {
  const result = await check(t, { 'coverage.json': '{}', 'results.xml': '<testsuites />' });

  assert.equal(result.status, 2, result.output);
  assert.match(result.output, /no Cobertura report/);
});

test('two reports in the folder fail, also in different subfolders', async (t) => {
  const content = report(server(...Object.values(full)));
  for (const second of ['coverage.cobertura.xml', 'older/coverage.cobertura.xml']) {
    const result = await check(t, { [reportName]: content, [second]: content });

    assert.equal(result.status, 2, result.output);
    assert.match(result.output, /2 Cobertura reports/);
  }
});

test('one report in a subfolder is found', async (t) => {
  const result = await check(t, { [`run/${reportName}`]: report(server(...Object.values(full))) });

  assert.equal(result.status, 0, result.output);
});

test('a report that cannot be read fails', async (t) => {
  const whole = report(server(...Object.values(full)));
  for (const content of [
    '',
    'not a report',
    whole.slice(0, whole.indexOf('</packages>')),
    whole.replaceAll(/ condition-coverage="[^"]*"/g, ''),
    whole.replaceAll(/ hits="\d+"/g, ''),
  ]) {
    const result = await check(t, { [reportName]: content });

    assert.equal(result.status, 2, result.output);
  }
});

test('a missing folder or a call with no folder fails', async (t) => {
  const missing = run(join(tmpdir(), 'olmcp-no-such-folder', 'here'));
  const none = run();

  assert.equal(missing.status, 2, missing.output);
  assert.equal(none.status, 2, none.output);
  assert.match(none.output, /folder/);
});

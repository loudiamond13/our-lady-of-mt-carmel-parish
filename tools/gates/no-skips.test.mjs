// A run of script tests fails when a test is skipped or still to do, when no test ran,
// or when a test file has no test that ran or did not come to its end.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';

const reporter = new URL('./no-skips.mjs', import.meta.url).href;

// Runs sample files with both reporters, as CI does. A text is one test file, and an object names each file.
// Without a source there is no file at all.
async function sample(t, source) {
  const dir = await mkdtemp(join(tmpdir(), 'olmcp-no-skips-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const files = typeof source === 'string' ? { 'sample.test.mjs': source } : (source ?? {});
  for (const [name, text] of Object.entries(files)) {
    await mkdir(dirname(join(dir, name)), { recursive: true });
    await writeFile(join(dir, name), `import { after, describe, test } from 'node:test';\n${text}\n`);
  }
  // With this set, Node takes the run for a part of the outer one.
  const { NODE_TEST_CONTEXT, ...env } = process.env;
  const result = spawnSync(
    process.execPath,
    [
      '--test',
      '--test-reporter=spec',
      '--test-reporter-destination=stdout',
      `--test-reporter=${reporter}`,
      '--test-reporter-destination=stderr',
      '**/*.test.mjs',
    ],
    { cwd: dir, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 60_000 },
  );
  assert.ifError(result.error);
  return { status: result.status, stderr: result.stderr };
}

const good = "test('runs', () => {});\n";

test('a run with one good test ends with 0', async (t) => {
  assert.deepEqual(await sample(t, good), { status: 0, stderr: '' });
});

test('a run with tests in a group ends with 0', async (t) => {
  const source = "describe('group', () => { test('runs', () => {}); });";
  assert.deepEqual(await sample(t, source), { status: 0, stderr: '' });
});

for (const [what, source, names] of [
  ['a skipped test', "test.skip('left out', () => {});", ['left out']],
  ['a test that skips itself', "test('left out', (t) => t.skip());", ['left out']],
  ['a test skipped with an empty reason', "test('left out', { skip: '' }, () => {});", ['left out']],
  ['a test still to do', "test.todo('later');", ['later']],
  ['a test still to do that fails', "test('later', { todo: true }, () => { throw new Error('not yet'); });", ['later']],
  [
    'a skipped test inside another test',
    "test('outer', async (t) => { await t.test('inner', { skip: true }, () => {}); });",
    ['inner'],
  ],
  ['a skipped group', "describe.skip('group', () => { test('inner', () => {}); });", ['group']],
  ['a group still to do', "describe.todo('group');", ['group']],
  ['a skipped test with quotes in its name', "test.skip('a \"quoted\" name');", ['a "quoted" name']],
]) {
  test(`${what} ends with 1 and is named`, async (t) => {
    const expected = names.map((name) => `not run: ${JSON.stringify(name)}\n`).join('');
    assert.deepEqual(await sample(t, good + source), { status: 1, stderr: expected });
  });
}

const noTestIn = (name) => `no test ran in ${JSON.stringify(name)}\n`;

for (const [what, source] of [
  ['no test file', undefined],
  ['a file with no test', ''],
  ['only an empty group', "describe('group', () => {});"],
  ['a file that ends before its tests', "process.exit(0);\ntest('never', () => {});"],
]) {
  test(`a run with ${what} ends with 1`, async (t) => {
    const named = source === undefined ? '' : noTestIn('sample.test.mjs');
    assert.deepEqual(await sample(t, source), { status: 1, stderr: `${named}no test ran\n` });
  });
}

test('a failed test still ends with 1', async (t) => {
  const source = "test('breaks', () => { throw new Error('broken'); });";
  assert.deepEqual(await sample(t, source), { status: 1, stderr: '' });
});

for (const [what, source] of [
  ['with no test', ''],
  ['with only an empty group', "describe('group', () => {});"],
  ['that ends before its tests', "process.exit(0);\ntest('never', () => {});"],
]) {
  test(`a file ${what} beside a good one is named`, async (t) => {
    const files = { 'good.test.mjs': good, 'sample.test.mjs': source };

    assert.deepEqual(await sample(t, files), { status: 1, stderr: noTestIn('sample.test.mjs') });
  });
}

test('each file with no test is named', async (t) => {
  const files = { 'good.test.mjs': good, 'one.test.mjs': '', 'two.test.mjs': "describe('group', () => {});" };

  const stderr = noTestIn('one.test.mjs') + noTestIn('two.test.mjs');
  assert.deepEqual(await sample(t, files), { status: 1, stderr });
});

test('a file in a folder below is named from the current folder, with /', async (t) => {
  const files = { 'good.test.mjs': good, 'below/deeper/sample.test.mjs': '' };

  assert.deepEqual(await sample(t, files), { status: 1, stderr: noTestIn('below/deeper/sample.test.mjs') });
});

test('a file with only a skipped group is named after the group', async (t) => {
  const files = { 'good.test.mjs': good, 'sample.test.mjs': "describe.skip('group', () => {});" };

  const stderr = `not run: "group"\n${noTestIn('sample.test.mjs')}`;
  assert.deepEqual(await sample(t, files), { status: 1, stderr });
});

test('a file whose tests all come from a helper file ends with 0', async (t) => {
  const files = {
    'helper.mjs': "export const cases = () => test('from the helper', () => {});",
    'sample.test.mjs': "import { cases } from './helper.mjs';\ncases();",
  };

  assert.deepEqual(await sample(t, files), { status: 0, stderr: '' });
});

const notEnded = (name) => `did not come to its end: ${JSON.stringify(name)}\n`;
// Late enough that the result of the test before has left the file.
const stop = (code = 0) => `async () => { await new Promise((done) => setTimeout(done, 200)); process.exit(${code}); }`;

for (const [what, source] of [
  ['in a later test', `test('stops', ${stop()});\ntest('never', () => {});`],
  ['in its last test', `test('stops', ${stop()});`],
  ['in a group', `describe('group', () => { test('stops', ${stop()}); });`],
  ['in a hook behind its last test', `after(${stop()});`],
  ['with another code', `test('stops', ${stop(3)});`],
]) {
  test(`a file that stops ${what} is named, alone and beside a good one`, async (t) => {
    const stops = good + source;
    const expected = { status: 1, stderr: notEnded('sample.test.mjs') };

    assert.deepEqual(await sample(t, stops), expected);
    assert.deepEqual(await sample(t, { 'good.test.mjs': good, 'sample.test.mjs': stops }), expected);
  });
}

test('each file that did not come to its end is named, sorted, from the current folder', async (t) => {
  const stops = good + `test('stops', ${stop()});`;
  const files = { 'good.test.mjs': good, 'two.test.mjs': stops, 'below/deeper/one.test.mjs': stops };

  const stderr = notEnded('below/deeper/one.test.mjs') + notEnded('two.test.mjs');
  assert.deepEqual(await sample(t, files), { status: 1, stderr });
});

test('a file that cannot be loaded, beside a good one, is named', async (t) => {
  const files = { 'good.test.mjs': good, 'sample.test.mjs': "import './missing.mjs';" };

  assert.deepEqual(await sample(t, files), { status: 1, stderr: notEnded('sample.test.mjs') });
});

test('a file that ends with a code set by hand came to its end', async (t) => {
  const files = { 'good.test.mjs': good, 'sample.test.mjs': `${good}process.exitCode = 3;` };

  assert.deepEqual(await sample(t, files), { status: 1, stderr: '' });
});

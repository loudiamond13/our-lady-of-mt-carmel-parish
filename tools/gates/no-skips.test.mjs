// A run of script tests fails when a test is skipped or still to do, or when no test ran.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

const reporter = new URL('./no-skips.mjs', import.meta.url).href;

// Runs a sample test file with both reporters, as CI does. Without a source there is no file at all.
async function sample(t, source) {
  const dir = await mkdtemp(join(tmpdir(), 'olmcp-no-skips-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  if (source !== undefined) {
    await writeFile(join(dir, 'sample.test.mjs'), `import { describe, test } from 'node:test';\n${source}\n`);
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
      '*.test.mjs',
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

for (const [what, source] of [
  ['no test file', undefined],
  ['a file with no test', ''],
  ['only an empty group', "describe('group', () => {});"],
  ['a file that ends before its tests', "process.exit(0);\ntest('never', () => {});"],
]) {
  test(`a run with ${what} ends with 1`, async (t) => {
    assert.deepEqual(await sample(t, source), { status: 1, stderr: 'no test ran\n' });
  });
}

test('a failed test still ends with 1', async (t) => {
  const source = "test('breaks', () => { throw new Error('broken'); });";
  assert.deepEqual(await sample(t, source), { status: 1, stderr: '' });
});

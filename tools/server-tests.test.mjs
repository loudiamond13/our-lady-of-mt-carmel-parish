import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { testRun } from './server-tests.mjs';

test('usage reporting is off for this run only', () => {
  const given = { PATH: 'somewhere', TESTINGPLATFORM_TELEMETRY_OPTOUT: '0' };

  const { env } = testRun([], given);

  assert.equal(env.TESTINGPLATFORM_TELEMETRY_OPTOUT, '1');
  assert.equal(env.DOTNET_CLI_TELEMETRY_OPTOUT, '1');
  assert.equal(env.PATH, 'somewhere');
  assert.deepEqual(given, { PATH: 'somewhere', TESTINGPLATFORM_TELEMETRY_OPTOUT: '0' });
});

test('a start through a linked folder still runs the tests', async (t) => {
  const base = await mkdtemp(join(tmpdir(), 'olmcp-link-'));
  t.after(() => rm(base, { recursive: true, force: true }));
  await symlink(fileURLToPath(new URL('.', import.meta.url)), join(base, 'tools'), 'junction');
  // With no PATH, dotnet cannot start, and the script must say so.
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^path$/i.test(key)));

  const result = spawnSync(process.execPath, [join(base, 'tools', 'server-tests.mjs')], {
    env: { ...env, PATH: '' },
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: 60_000,
  });

  assert.equal(result.status, 2, result.stdout);
  assert.match(result.stderr, /dotnet did not start/);
});

test('the server tests run, with any extra options after them', () => {
  assert.deepEqual(testRun(['--no-build', '-c', 'Release'], {}).args.slice(0, 2), ['test', '--project']);
  assert.match(testRun([], {}).args[2], /OLMCP\.Server\.Tests[\\/]OLMCP\.Server\.Tests\.csproj$/);
  assert.deepEqual(testRun(['--no-build', '-c', 'Release'], {}).args.slice(3), ['--no-build', '-c', 'Release']);
});

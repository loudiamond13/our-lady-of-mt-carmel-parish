import assert from 'node:assert/strict';
import { test } from 'node:test';
import { testRun } from './server-tests.mjs';

test('usage reporting is off for this run only', () => {
  const given = { PATH: 'somewhere', TESTINGPLATFORM_TELEMETRY_OPTOUT: '0' };

  const { env } = testRun([], given);

  assert.equal(env.TESTINGPLATFORM_TELEMETRY_OPTOUT, '1');
  assert.equal(env.DOTNET_CLI_TELEMETRY_OPTOUT, '1');
  assert.equal(env.PATH, 'somewhere');
  assert.deepEqual(given, { PATH: 'somewhere', TESTINGPLATFORM_TELEMETRY_OPTOUT: '0' });
});

test('the server tests run, with any extra options after them', () => {
  assert.deepEqual(testRun(['--no-build', '-c', 'Release'], {}).args.slice(0, 2), ['test', '--project']);
  assert.match(testRun([], {}).args[2], /OLMCP\.Server\.Tests[\\/]OLMCP\.Server\.Tests\.csproj$/);
  assert.deepEqual(testRun(['--no-build', '-c', 'Release'], {}).args.slice(3), ['--no-build', '-c', 'Release']);
});

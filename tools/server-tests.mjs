// Runs the server tests by hand, with Microsoft's usage reporting off for this run only.
// Usage: node tools/server-tests.mjs [options for dotnet test]
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const project = fileURLToPath(new URL('../OLMCP.Server.Tests/OLMCP.Server.Tests.csproj', import.meta.url));

export function testRun(options, env) {
  return {
    args: ['test', '--project', project, ...options],
    env: { ...env, TESTINGPLATFORM_TELEMETRY_OPTOUT: '1', DOTNET_CLI_TELEMETRY_OPTOUT: '1' },
  };
}

// Anything but a plain import runs the tests, so it cannot pass by doing nothing.
if (import.meta.main !== false) {
  const { args, env } = testRun(process.argv.slice(2), process.env);
  const { status, error } = spawnSync('dotnet', args, { env, stdio: ['ignore', 'inherit', 'inherit'] });
  if (error) console.error(`dotnet did not start: ${error.code}`);
  process.exitCode = status ?? 2;
}

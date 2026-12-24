import { randomUUID } from 'node:crypto';
import { rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { env } from 'node:process';

import { defineConfig, devices } from '@playwright/test';

const origin = `https://127.0.0.1:${env.OLMCP_E2E_PORT ?? 7218}`;

// The published app and its log files, in a new folder for this run. Removed once the run has stopped the server.
const folder = join(tmpdir(), `olmcp-e2e-${randomUUID()}`);
process.on('exit', () => rmSync(folder, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 }));

// Published, as on the host: plain build output serves no client files outside Development.
const publish = `dotnet publish OLMCP.Server.csproj -c Release -v quiet --disable-build-servers -o "${folder}"`;
const start = `dotnet "${join(folder, 'OLMCP.Server.dll')}" --contentRoot "${folder}"`;

// The client must be built first. Never the dev server.
export default defineConfig({
  testDir: './e2e',
  workers: 1,
  // In CI a failed test is tried once more (D-131). On the PC a flaky test fails at once.
  retries: env.CI ? 1 : 0,
  forbidOnly: true,
  // tools/gates/client-reports.mjs reads the JSON report.
  reporter: [['list'], ['json', { outputFile: '../TestResults/playwright.json' }]],
  use: { baseURL: origin, ignoreHTTPSErrors: true, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
    {
      name: 'phone',
      use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
    },
  ],
  webServer: {
    command: `${publish} && ${start}`,
    cwd: '../OLMCP.Server',
    url: origin,
    ignoreHTTPSErrors: true,
    // The publish comes first.
    timeout: 180_000,
    // Shows why a publish failed. The app itself writes nothing to the console.
    stdout: 'pipe',
    // A busy port is an error, so another program is never tested or touched.
    reuseExistingServer: false,
    env: {
      ASPNETCORE_ENVIRONMENT: 'Production',
      ASPNETCORE_URLS: origin,
      // Nothing listens there, so the run reaches no real database.
      ConnectionStrings__AppDb:
        'Server=127.0.0.1,1;Database=no-such-database;Integrated Security=true;Connect Timeout=2',
      Logs__Folder: join(folder, 'logs'),
    },
  },
});

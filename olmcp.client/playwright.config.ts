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

// The first three are the names that the server tests use.
const databaseSettings = ['TestSql__Server', 'TestSql__User', 'TestSql__Password', 'E2E_DATABASE'] as const;
const needed = databaseSettings.join(', ');

// The message names the setting and never shows its value.
function setting(name: (typeof databaseSettings)[number]): string {
  const value = env[name];
  if (!value) throw new Error(`${name} is not set. A database needs all of ${needed}.`);
  // One of these could add a part of its own to the connection string.
  if (/[;="'\r\n]/.test(value)) throw new Error(`${name} must not hold ;, =, a quote or a line break.`);
  return value;
}

function connectionString(): string {
  if (!env.TestSql__Server) {
    // In CI the run never goes on without a database.
    if (env.CI) throw new Error(`With CI set, the browser tests need a database. Set ${needed}.`);
    // Nothing listens there, so the run reaches no real database.
    return 'Server=127.0.0.1,1;Database=no-such-database;Integrated Security=true;Connect Timeout=2';
  }
  return [
    ['Server', setting('TestSql__Server')],
    ['Database', setting('E2E_DATABASE')],
    ['User Id', setting('TestSql__User')],
    ['Password', setting('TestSql__Password')],
    ['Encrypt', 'true'],
    // The throwaway container signs its own certificate.
    ['TrustServerCertificate', 'true'],
    ['Connect Timeout', '5'],
  ]
    .map((pair) => pair.join('='))
    .join(';');
}

// Read before any test, so a wrong setting stops the whole run. The app gets it from this process:
// the JSON report holds webServer.env, so it is not named there.
env.ConnectionStrings__AppDb = connectionString();

const desktopSize = { width: 1280, height: 800 };
const phoneSize = { width: 390, height: 844 };

const chromium = [
  { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: desktopSize } },
  { name: 'phone', use: { ...devices['Desktop Chrome'], viewport: phoneSize, isMobile: true, hasTouch: true } },
];
// The phone of Firefox has touch and no isMobile.
const firefoxAndWebkit = [
  { name: 'desktop firefox', use: { ...devices['Desktop Firefox'], viewport: desktopSize } },
  { name: 'phone firefox', use: { ...devices['Desktop Firefox'], viewport: phoneSize, hasTouch: true } },
  { name: 'desktop webkit', use: { ...devices['Desktop Safari'], viewport: desktopSize } },
  { name: 'phone webkit', use: { ...devices['Desktop Safari'], viewport: phoneSize, isMobile: true, hasTouch: true } },
];

// D-137: Firefox and WebKit are installed on GitHub's machines only.
const browsers = env.E2E_BROWSERS ?? 'chromium';
if (browsers !== 'chromium' && browsers !== 'all') throw new Error('E2E_BROWSERS must be chromium or all.');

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
  projects: browsers === 'all' ? [...chromium, ...firefoxAndWebkit] : chromium,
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
      Logs__Folder: join(folder, 'logs'),
      // D-263: the tests see the site, not "Coming soon".
      Preview__Lock: 'off',
    },
  },
});

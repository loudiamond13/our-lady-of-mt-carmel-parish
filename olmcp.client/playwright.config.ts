import { randomInt, randomUUID } from 'node:crypto';
import { rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { env } from 'node:process';

import { defineConfig, devices } from '@playwright/test';

const origin = `https://127.0.0.1:${env.OLMCP_E2E_PORT ?? 7218}`;
// A second copy of the app, with the "Coming soon" lock on (D-263).
export const lockedOrigin = `https://127.0.0.1:${env.OLMCP_E2E_LOCKED_PORT ?? 7220}`;

// The published app and its log files, in a new folder for this run. Removed once the run has stopped the servers.
const folder = join(tmpdir(), `olmcp-e2e-${randomUUID()}`);
process.on('exit', () => rmSync(folder, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 }));

const logs = join(folder, 'logs');
const lockedLogs = join(folder, 'logs-locked');
const jsonReport = '../TestResults/playwright.json';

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

// The preview code of this run, made by chance. It reaches the app as the database setting does. A
// worker reads this file again and keeps the code of the process that started it.
const codeLetters = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
if (env.TEST_WORKER_INDEX === undefined) {
  env.Preview__Code = Array.from({ length: 20 }, () => codeLetters[randomInt(codeLetters.length)]).join('');
}

// One copy of the published app. A busy port is an error, so another program is never tested or touched.
const server = (address: string, command: string, settings: Record<string, string>) => ({
  command,
  cwd: '../OLMCP.Server',
  url: address,
  ignoreHTTPSErrors: true,
  // Shows why a publish failed. The app itself writes nothing to the console.
  stdout: 'pipe' as const,
  reuseExistingServer: false,
  env: { ASPNETCORE_ENVIRONMENT: 'Production', ASPNETCORE_URLS: address, ...settings },
});

const desktopSize = { width: 1280, height: 800 };
const phoneSize = { width: 390, height: 844 };

const projects = {
  chromium: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: desktopSize } },
    { name: 'phone', use: { ...devices['Desktop Chrome'], viewport: phoneSize, isMobile: true, hasTouch: true } },
  ],
  // The phone of Firefox has touch and no isMobile.
  firefox: [
    { name: 'desktop firefox', use: { ...devices['Desktop Firefox'], viewport: desktopSize } },
    { name: 'phone firefox', use: { ...devices['Desktop Firefox'], viewport: phoneSize, hasTouch: true } },
  ],
  webkit: [
    { name: 'desktop webkit', use: { ...devices['Desktop Safari'], viewport: desktopSize } },
    {
      name: 'phone webkit',
      use: { ...devices['Desktop Safari'], viewport: phoneSize, isMobile: true, hasTouch: true },
    },
  ],
};

// D-137: Firefox and WebKit are installed on GitHub's machines only.
const browser = env.E2E_BROWSER ?? 'chromium';
if (browser !== 'chromium' && browser !== 'firefox' && browser !== 'webkit') {
  throw new Error('E2E_BROWSER must be chromium, firefox or webkit.');
}

// The client must be built first. Never the dev server.
export default defineConfig({
  testDir: './e2e',
  workers: 1,
  // In CI a failed test is tried once more (D-131). On the PC a flaky test fails at once.
  retries: env.CI ? 1 : 0,
  forbidOnly: true,
  // tools/gates/client-reports.mjs reads the JSON report.
  reporter: [
    ['list'],
    ['json', { outputFile: jsonReport }],
    ['./e2e/support/reasons.ts'],
    // Last, so the report is written and the apps are stopped when it searches for the code.
    [
      './e2e/support/codeSearch.ts',
      {
        report: join(import.meta.dirname, jsonReport),
        results: join(import.meta.dirname, 'test-results'),
        logs: [logs, lockedLogs],
      },
    ],
  ],
  use: { baseURL: origin, ignoreHTTPSErrors: true, trace: 'retain-on-failure' },
  projects: projects[browser],
  // The publish comes first, once for both. Playwright starts the second app when the first answers.
  webServer: [
    {
      // D-263: these tests see the site, not "Coming soon".
      ...server(origin, `${publish} && ${start}`, { Logs__Folder: logs, Preview__Lock: 'off' }),
      timeout: 180_000,
    },
    server(lockedOrigin, start, { Logs__Folder: lockedLogs, Preview__Lock: 'on' }),
  ],
});

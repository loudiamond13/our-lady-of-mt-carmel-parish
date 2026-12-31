// Measures one page with Lighthouse five times, one run after the other (TEST-07, D-120).
// Usage: node tools/run-lighthouse.mjs <address> <report folder>
// The browser is the Chromium that Playwright installs, so its version is fixed.
// Ends with 0 after five runs, and with 2 when a run could not be made.
// A stop signal (SIGINT, SIGTERM or SIGHUP) stops the running measurement and ends with 2.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';

const runs = 5;
const notRun = 2;
const stopSignals = ['SIGINT', 'SIGTERM', 'SIGHUP'];
const usage = 'use: node tools/run-lighthouse.mjs <address> <report folder>';
const install = 'npm ci, then npm exec --no -- playwright install chromium, both in olmcp.client';

// Looked up only when asked, so this file loads where the client packages are not installed.
const installed = createRequire(new URL('../olmcp.client/package.json', import.meta.url));

// The exit code of the program, or null when a signal ended it or told this script to stop.
export function runNode(args, env, signals = process) {
  return new Promise((ended, broke) => {
    const child = spawn(process.execPath, args, { env, stdio: ['ignore', 'inherit', 'inherit'] });
    let stopped = false;
    const onSignal = () => {
      stopped = true;
      child.kill();
    };
    for (const name of stopSignals) signals.on(name, onSignal);
    const unlisten = () => {
      for (const name of stopSignals) signals.off(name, onSignal);
    };
    child.once('error', (error) => {
      unlisten();
      broke(error);
    });
    child.once('exit', (code) => {
      unlisten();
      ended(stopped ? null : code);
    });
  });
}

const machine = {
  commandLine: () => installed.resolve('lighthouse/cli/index.js'),
  browser: () => installed('playwright').chromium.executablePath(),
  runNode,
  env: process.env,
  say: (line) => console.error(line),
};

export async function run(args, replaced = {}) {
  const parts = { ...machine, ...replaced };
  const refuse = (why) => {
    parts.say(`run-lighthouse: ${why}`);
    return notRun;
  };
  const [address, asked] = args;
  if (args.length !== 2 || !address || !asked) return refuse(usage);

  // An error of a lookup or of the file system holds a full path, so only its code is shown.
  let step = 'the report folder';
  try {
    const folder = resolve(asked);
    mkdirSync(folder, { recursive: true });
    // An old report must never count.
    if (readdirSync(folder).length > 0) return refuse('the report folder is not empty');
    step = 'the installed Lighthouse';
    const commandLine = parts.commandLine();
    step = 'the installed browser';
    const browser = parts.browser();
    if (!existsSync(browser)) return refuse(`the browser of Playwright is missing. Run ${install}`);

    const env = { ...parts.env, CHROME_PATH: browser };
    // D-328: without --disable-gpu the score can measure the start of the machine's graphics card, not the page.
    // Without --no-sandbox the browser does not start on the CI machine, which is thrown away.
    const sandbox = parts.env.CI ? ['--no-sandbox'] : [];
    const flags = ['--headless=new', '--ignore-certificate-errors', '--disable-gpu', ...sandbox];
    for (let number = 1; number <= runs; number++) {
      step = `run ${number}`;
      const options = [
        '--output=json',
        `--output-path=${join(folder, `${number}.json`)}`,
        '--only-categories=performance,accessibility,best-practices,seo',
        '--no-enable-error-reporting',
        '--quiet',
        `--chrome-flags=${flags.join(' ')}`,
      ];
      const code = await parts.runNode([commandLine, address, ...options], env);
      if (code !== 0) return refuse(`run ${number} ended with ${code ?? 'a signal'}`);
    }
    return 0;
  } catch (error) {
    return refuse(`could not use ${step} (${error.code ?? error.name})`);
  }
}

// Anything but a plain import runs the measurement, so it cannot pass by doing nothing.
if (import.meta.main !== false) process.exitCode = await run(process.argv.slice(2));

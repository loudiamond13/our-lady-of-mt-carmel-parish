// Runs one command while the published app is up, so a scan only ever sees the real app.
// Usage: node tools/with-app.mjs <published folder> [--log <file>] -- <command> [its options]
// Ends with the code of the command. Ends with 70 when the app or the command could not be run, and
// when the app ended before the command did.
// A stop signal (SIGINT, SIGTERM or SIGHUP) stops the app and ends with 70. A command that already
// runs is left to run to its own end (D-189).
import { spawn, spawnSync } from 'node:child_process';
import { closeSync, mkdtempSync, openSync, readFileSync, rmSync } from 'node:fs';
import { get } from 'node:https';
import { connect } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setImmediate as nextTurn, setTimeout as sleep } from 'node:timers/promises';

// A code that ZAP and Lighthouse do not use.
const notRun = 70;
const stopSignals = ['SIGINT', 'SIGTERM', 'SIGHUP'];
const host = '127.0.0.1';
const port = 7218;
const origin = `https://${host}:${port}`;
const parish = 'Our Lady of Mt. Carmel Parish';
// Only the real page has these two. A page without scripts, such as "Coming soon", has neither.
const startElement = '<div id="root">';
const appScript = /<script [^>]*src="\/assets\/[^"]+\.js"/;
// Nothing listens there, so the app reaches no database.
const noDatabase = 'Server=127.0.0.1,1;Database=no-such-database;Integrated Security=true;Connect Timeout=2';
const usage = 'use: node tools/with-app.mjs <published folder> [--log <file>] -- <command> [its options]';

function parse(args) {
  const [folder, ...rest] = args;
  const log = rest[0] === '--log' ? rest.splice(0, 2)[1] : undefined;
  const [dashes, ...command] = rest;
  if (!folder || folder.startsWith('--') || dashes !== '--' || command.length === 0) return undefined;
  return { folder: resolve(folder), log, command };
}

function start(program, args, options) {
  const child = spawn(program, args, options);
  const done = new Promise((ended) => {
    child.once('error', (error) => ended({ error: error.code }));
    child.once('exit', (code) => ended({ code }));
  });
  return { done, kill: (signal) => child.kill(signal) };
}

export async function runCommand([program, ...args], out = 'inherit') {
  const { code, error } = await start(program, args, { stdio: ['ignore', out, out] }).done;
  if (error) throw Object.assign(new Error('the command did not start'), { code: error });
  return code ?? notRun;
}

// Only a refused connection shows that the address is free.
function answers() {
  return new Promise((taken) => {
    const socket = connect({ host, port });
    const end = (answered) => {
      socket.destroy();
      taken(answered);
    };
    socket.setTimeout(10_000, () => end(true));
    socket.once('connect', () => end(true));
    socket.once('error', (error) => end(error.code !== 'ECONNREFUSED'));
  });
}

// The public half of the development certificate. The app serves with it.
function certificate(folder) {
  const file = join(folder, 'dev.pem');
  const env = { ...process.env, DOTNET_CLI_TELEMETRY_OPTOUT: '1' };
  const args = ['dev-certs', 'https', '--export-path', file, '--format', 'Pem'];
  if (spawnSync('dotnet', args, { env, stdio: 'ignore' }).status !== 0) throw new Error('no export');
  return readFileSync(file);
}

// Trusts that one certificate and no other.
function readPage(ca, timeout) {
  return new Promise((answered, failed) => {
    const signal = AbortSignal.timeout(timeout);
    const options = { host, port, path: '/', servername: 'localhost', ca, agent: false, signal };
    get(options, (response) => {
      let body = '';
      response.setEncoding('utf8');
      response.on('data', (part) => (body += part));
      response.on('end', () => answered({ status: response.statusCode, body }));
      response.on('error', failed);
    }).on('error', failed);
  });
}

const machine = {
  answers,
  certificate,
  startApp: (args, env, out = 'inherit') => start('dotnet', args, { env, stdio: ['ignore', out, out] }),
  readPage,
  runCommand,
  now: () => performance.now(),
  sleep,
  say: (line) => console.error(line),
  signals: process,
};

const isRealPage = (body) => body.includes(parish) && body.includes(startElement) && appScript.test(body);

// Why the command must not run, or nothing when the app answers with the real page of the parish.
async function whyNot(app, ca, { readPage, now, sleep }) {
  let ended = false;
  app.done.then(() => (ended = true));
  const deadline = now() + 60_000;
  let last;
  for (;;) {
    if (ended) return 'the app ended early';
    const left = deadline - now();
    if (left <= 0) return `the app did not answer in 60 seconds (last: ${last})`;
    let page;
    try {
      page = await readPage(ca, Math.ceil(Math.min(left, 5_000)));
    } catch (error) {
      last = error.code ?? error.name;
      await sleep(500);
      continue;
    }
    if (ended) return 'the app ended early';
    if (page.status === 200 && isRealPage(page.body)) return undefined;
    return `the answer is not the page of the parish (status ${page.status})`;
  }
}

// One more turn, so that an end of the app that is already waiting is seen.
async function hasEnded(app) {
  let ended = false;
  app.done.then(() => (ended = true));
  await nextTurn();
  return ended;
}

// By its own handle, so no other process is touched.
async function stop(app) {
  app.kill();
  const harder = setTimeout(() => app.kill('SIGKILL'), 10_000);
  await app.done;
  clearTimeout(harder);
}

export async function run(args, replaced = {}) {
  const parts = { ...machine, ...replaced };
  let stopped;
  let app;
  let down;
  // Once, whether a stop signal or the end of the run asks first.
  const takeDown = () => (down ??= app && stop(app));
  const onSignal = (name) => {
    stopped ??= name;
    takeDown();
  };
  // After a stop signal, the signal is the only reason that is named.
  const refuse = (why) => {
    if (!stopped) parts.say(`with-app: ${why}`);
    return notRun;
  };

  const whileUp = async () => {
    const asked = parse(args);
    if (!asked) return refuse(usage);
    const { folder, log, command } = asked;

    let step = 'the check of the address';
    let out;
    let temporary;
    try {
      if (await parts.answers()) return refuse(`${origin} already answers`);
      step = 'the log file';
      if (log) out = openSync(log, 'w');
      step = 'the certificate';
      temporary = mkdtempSync(join(tmpdir(), 'olmcp-app-'));
      const ca = parts.certificate(temporary);
      step = 'the app';
      const env = {
        ...process.env,
        ASPNETCORE_ENVIRONMENT: 'Production',
        ASPNETCORE_URLS: origin,
        ConnectionStrings__AppDb: noDatabase,
        Logs__Folder: join(temporary, 'logs'),
        // D-263: the checks see the site, not "Coming soon".
        Preview__Lock: 'off',
      };
      // Again, because another program may have come up during the steps above.
      step = 'the check of the address';
      if (await parts.answers()) return refuse(`${origin} already answers`);
      if (stopped) return notRun;
      step = 'the app';
      app = parts.startApp([join(folder, 'OLMCP.Server.dll'), '--contentRoot', folder], env, out);
      const why = await whyNot(app, ca, parts);
      if (stopped || why) return refuse(why);
      step = 'the command';
      const code = await parts.runCommand(command, out);
      if (await hasEnded(app)) return refuse(`the app ended before the command did (the command ended with ${code})`);
      return code;
    } catch (error) {
      return refuse(`could not run ${step} (${error.code ?? error.name})`);
    } finally {
      await takeDown();
      if (out !== undefined) closeSync(out);
      if (temporary) rmSync(temporary, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 });
    }
  };

  for (const name of stopSignals) parts.signals.on(name, onSignal);
  try {
    const code = await whileUp();
    if (!stopped) return code;
    parts.say(`with-app: stopped by ${stopped}`);
    return notRun;
  } finally {
    for (const name of stopSignals) parts.signals.off(name, onSignal);
  }
}

// Anything but a plain import runs the command, so it cannot pass by doing nothing.
if (import.meta.main !== false) process.exitCode = await run(process.argv.slice(2));

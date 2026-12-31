// Starts the test inbox and the app for development, and stops both (D-445). F5 still works without it.
// Usage: node tools/dev.mjs
// Ends with 0 after Ctrl+C, and with 1 when something did not start or ended by itself.
// It stops only the two programs that it started. It reads no database and writes to none: the app does what it
// does on F5, with its mail settings pointed at the test inbox.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { connect } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const project = join(root, 'OLMCP.Server');
const projectFile = join(project, 'OLMCP.Server.csproj');
const stopSignals = ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK'];
// This PC only.
const host = '127.0.0.1';
// The test inbox passes nothing on, so nobody gets an email from this address.
const from = 'parish@example.test';
// The folder of one run, in the temp folder.
const prefix = 'olmcp-dev-';
// Nothing listens at an address that gives one of these.
const free = ['ECONNREFUSED', 'EADDRNOTAVAIL', 'ENETUNREACH', 'EAFNOSUPPORT'];

// What F5 uses: the "https" launch profile, and the address of the client's dev server.
export function profile(folder = project) {
  const text = (...path) => readFileSync(join(folder, ...path), 'utf8').replace(/^\uFEFF/, '');
  const { https } = JSON.parse(text('Properties', 'launchSettings.json')).profiles;
  const client = /<SpaProxyServerUrl>([^<]+)</.exec(text('OLMCP.Server.csproj'))[1];
  const [app, plain] = https.applicationUrl.split(';').map((address) => Number(new URL(address).port));
  return {
    urls: https.applicationUrl,
    env: https.environmentVariables,
    ports: { app, plain, client: Number(new URL(client).port) },
  };
}

// Whether something listens on this PC at the port, on either of its two own addresses.
export async function answers(port) {
  const reaches = (address) =>
    new Promise((taken) => {
      const socket = connect({ host: address, port });
      const end = (answered) => {
        socket.destroy();
        taken(answered);
      };
      socket.setTimeout(2_000, () => end(true));
      socket.once('connect', () => end(true));
      socket.once('error', (error) => end(!free.includes(error.code)));
    });
  return (await Promise.all([host, '::1'].map(reaches))).includes(true);
}

function start(program, args, options) {
  const child = spawn(program, args, options);
  let ended = false;
  const done = new Promise((resolve) => {
    const end = (result) => {
      ended = true;
      resolve(result);
    };
    child.once('error', (error) => end({ error: error.code }));
    child.once('exit', (code) => end({ code }));
  });
  return { done, ended: () => ended, kill: (signal) => child.kill(signal) };
}

const quiet = (env) => ({ ...env, DOTNET_CLI_TELEMETRY_OPTOUT: '1' });

async function build(env) {
  const args = ['build', projectFile, '--nologo'];
  const { code } = await start('dotnet', args, { env: quiet(env), stdio: ['ignore', 'inherit', 'inherit'] }).done;
  return code === 0;
}

// The built program itself, so that stopping it stops the app and not a program around it.
function appProgram(env) {
  const args = ['msbuild', projectFile, '-getProperty:TargetPath'];
  const found = spawnSync('dotnet', args, { env: quiet(env), encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
  if (found.status !== 0) throw new Error('the built app was not found');
  return { program: 'dotnet', args: [found.stdout.trim()], cwd: project };
}

const remove = (folder) => rmSync(folder, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 });

// The folders of runs that were ended by force, with their old emails (D-419). Only asked for while the ports
// are free, so no other run uses one. A link does not count as a folder, and none is followed.
function removeLeftovers(temp, say) {
  for (const entry of readdirSync(temp, { withFileTypes: true })) {
    if (!entry.isDirectory() || !entry.name.startsWith(prefix)) continue;
    try {
      remove(join(temp, entry.name));
    } catch (error) {
      say(`dev: an old folder in the temp folder could not be removed (${error.code})`);
    }
  }
}

const machine = {
  env: process.env,
  temp: tmpdir(),
  mailpit: { program: join(root, 'tools', 'bin', process.platform === 'win32' ? 'mailpit.exe' : 'mailpit'), before: [] },
  inboxPorts: { smtp: 1025, inbox: 8025 },
  exists: existsSync,
  profile,
  answers,
  start,
  build,
  appProgram,
  now: () => performance.now(),
  sleep,
  say: (line) => console.log(line),
  signals: process,
};

// The variables of this process, without those that the new ones replace. Windows does not tell capitals apart.
function variables(env, drop, add) {
  const names = Object.keys(add).map((name) => name.toUpperCase());
  const kept = Object.entries(env).filter(([name]) => !drop.test(name) && !names.includes(name.toUpperCase()));
  return { ...Object.fromEntries(kept), ...add };
}

// Waits for the promise, but no longer than the time.
async function within(promise, time, wait) {
  const timer = new AbortController();
  await Promise.race([promise, wait(time, undefined, { signal: timer.signal }).catch(() => {})]);
  timer.abort();
}

export async function run(args, replaced = {}) {
  const parts = { ...machine, ...replaced };
  const started = [];
  let stopped;
  let signalled;
  const stop = new Promise((resolve) => (signalled = resolve));
  const onSignal = (name) => {
    stopped ??= name;
    signalled();
  };
  const refuse = (why) => {
    parts.say(`dev: ${why}`);
    return 1;
  };
  let folder;

  // By their own handles, so no other program is touched.
  const takeDown = () =>
    Promise.all(
      started.map(async (child) => {
        // Ctrl+C reaches both programs too, so they get a moment to end by themselves.
        if (stopped === 'SIGINT') await within(child.done, 5_000, parts.sleep);
        if (child.ended()) return;
        child.kill();
        await within(child.done, 10_000, parts.sleep);
        if (!child.ended()) child.kill('SIGKILL');
        await child.done;
      }),
    );

  const whileUp = async () => {
    if (args.length > 0) return refuse('use: node tools/dev.mjs');
    const { program, before } = parts.mailpit;
    if (!parts.exists(program)) {
      return refuse('Mailpit is missing, so nothing was started. Install it with: bash tools/get-tools.sh mailpit');
    }

    const app = parts.profile();
    const { smtp, inbox } = parts.inboxPorts;
    const ports = [
      [smtp, 'the test inbox'],
      [inbox, 'the page of the test inbox'],
      [app.ports.app, 'the app'],
      [app.ports.plain, 'the app'],
      [app.ports.client, "the client's dev server"],
    ];
    const inUse = async () => {
      for (const [port, what] of ports) {
        if (await parts.answers(port)) {
          return `Port ${port} (${what}) is already in use, so nothing was started. Close what uses it, such as a run with F5, and try again.`;
        }
      }
      return undefined;
    };

    let why = await inUse();
    if (why) return refuse(why);
    parts.say('dev: building the app');
    if (!(await parts.build(parts.env))) {
      return stopped ? 0 : refuse('the app did not build, so nothing was started');
    }
    // Again, because a build takes a while.
    why = await inUse();
    if (why) return refuse(why);
    if (stopped) return 0;

    // Waits until the program answers on its ports.
    const up = async (child, what, wanted) => {
      const deadline = parts.now() + 60_000;
      for (;;) {
        if (stopped) return 0;
        if (child.ended()) return refuse(`${what} ended before it answered`);
        if ((await Promise.all(wanted.map(parts.answers))).every(Boolean) && !child.ended()) return undefined;
        if (parts.now() >= deadline) return refuse(`${what} did not answer in 60 seconds`);
        await parts.sleep(200);
      }
    };
    const launch = (command, commandArgs, options) => {
      const child = parts.start(command, commandArgs, { stdio: ['ignore', 'inherit', 'inherit'], ...options });
      started.push(child);
      return child;
    };

    // The inbox keeps its emails here, so each start is empty and nothing stays on the PC (D-419).
    removeLeftovers(parts.temp, parts.say);
    folder = mkdtempSync(join(parts.temp, prefix));
    const temporary = { TEMP: folder, TMP: folder, TMPDIR: folder };
    const inboxProcess = launch(
      program,
      [
        ...before,
        ...['--smtp', `${host}:${smtp}`, '--listen', `${host}:${inbox}`],
        ...['--disable-version-check', '--smtp-disable-rdns', '--block-remote-css-and-fonts', '--quiet'],
      ],
      // No setting for Mailpit from the machine: one could pass email on.
      { cwd: folder, env: variables(parts.env, /^MP_/i, temporary) },
    );
    let code = await up(inboxProcess, 'the test inbox', [smtp, inbox]);
    if (code !== undefined) return code;

    const { program: appPath, args: appArgs, cwd } = parts.appProgram(parts.env);
    const mail = {
      Mail__Host: host,
      Mail__Port: String(smtp),
      Mail__Security: 'none',
      Mail__From: from,
      // Empty, so that a sign-in from the user secrets is not used for the test inbox.
      Mail__User: '',
      Mail__Password: '',
    };
    const env = variables(parts.env, /^Mail__/i, { ...app.env, ASPNETCORE_URLS: app.urls, ...mail });
    const appProcess = launch(appPath, appArgs, { cwd, env });
    code = await up(appProcess, 'the app', [app.ports.app]);
    if (code !== undefined) return code;

    parts.say(`dev: the test inbox is at http://${host}:${inbox}`);
    parts.say(`dev: the app is at ${app.urls.split(';')[0]}`);
    parts.say('dev: press Ctrl+C to stop both');
    const first = await Promise.race([
      inboxProcess.done.then(() => 'the test inbox'),
      appProcess.done.then(() => 'the app'),
      stop,
    ]);
    // Ctrl+C can end a program before this process has seen it.
    if (first) await within(stop, 500, parts.sleep);
    return stopped ? 0 : refuse(`${first} ended, so both are stopped`);
  };

  for (const name of stopSignals) parts.signals.on(name, onSignal);
  try {
    return await whileUp();
  } catch (error) {
    return refuse(`could not start (${error.code ?? error.message})`);
  } finally {
    await takeDown();
    if (folder) remove(folder);
    for (const name of stopSignals) parts.signals.off(name, onSignal);
  }
}

// Anything but a plain import runs the command, so it cannot pass by doing nothing.
if (import.meta.main !== false) process.exitCode = await run(process.argv.slice(2));

import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setImmediate as nextTurn } from 'node:timers/promises';
import { after, test } from 'node:test';
import { answers, profile, run } from './dev.mjs';

const scratch = mkdtempSync(join(tmpdir(), 'dev-test-'));
after(() => rmSync(scratch, { recursive: true, force: true }));

// The temp folder of one run, so no test touches the one of the machine.
const temporary = () => mkdtempSync(join(scratch, 'temp-'));

const ports = { smtp: 1025, inbox: 8025, app: 7116, plain: 5019, client: 65319 };
const launch = {
  urls: 'https://localhost:7116;http://localhost:5019',
  env: { ASPNETCORE_ENVIRONMENT: 'Development' },
  ports: { app: ports.app, plain: ports.plain, client: ports.client },
};

// The programs, the ports, the build, the clock and the stop signals are stand-ins. No .NET, no Mailpit and no port.
function fakes({ taken = [], takenByTheBuild = [], built = true, endsAtOnce, silent, temp = temporary() } = {}) {
  const signals = new EventEmitter();
  const open = new Set(taken);
  const seen = { events: [], said: [], starts: {}, kills: {}, children: {}, signals };
  let clock = 0;
  const start = (program, args, options) => {
    const name = program === 'inbox-program' ? 'inbox' : 'app';
    const own = name === 'inbox' ? [ports.smtp, ports.inbox] : [ports.app, ports.plain];
    seen.events.push(`${name} starts`);
    seen.starts[name] = { program, args, options };
    seen.kills[name] = [];
    let finish;
    let ended = false;
    const done = new Promise((resolve) => (finish = resolve));
    const end = () => {
      ended = true;
      for (const port of own) open.delete(port);
      finish({ code: 0 });
    };
    if (endsAtOnce === name) end();
    else if (silent !== name) for (const port of own) open.add(port);
    const child = {
      done,
      ended: () => ended,
      kill: (signal) => {
        seen.kills[name].push(signal);
        seen.events.push(`${name} is stopped`);
        end();
      },
    };
    seen.children[name] = { end };
    return child;
  };
  const parts = {
    temp,
    signals,
    start,
    env: { PATH: 'somewhere', Mail__User: 'planted-user', MAIL__HOST: 'mail.example.test', MP_SMTP_RELAY_ALL: 'true' },
    mailpit: { program: 'inbox-program', before: [] },
    exists: () => true,
    profile: () => launch,
    answers: async (port) => open.has(port),
    build: async () => {
      seen.events.push('build');
      for (const port of takenByTheBuild) open.add(port);
      return built;
    },
    appProgram: () => ({ program: 'app-program', args: ['OLMCP.Server.dll'], cwd: 'the project' }),
    now: () => clock,
    // Time passes at once for the clock, and in a moment for the run.
    sleep: (ms, value, options) => {
      clock += ms;
      return new Promise((later) => setTimeout(later, 2, value)).then((same) => {
        options?.signal?.throwIfAborted();
        return same;
      });
    },
    say: (line) => seen.said.push(line),
  };
  return { seen, parts, open };
}

const signal = (seen, name) => seen.signals.emit(name, name);
const text = (seen) => seen.said.join('\n');
const noListener = (seen) => assert.deepEqual(seen.signals.eventNames(), [], 'no listener is left');

// Runs until the command says that both are up.
async function up(options, args = []) {
  const made = fakes(options);
  let ready;
  const started = new Promise((resolve) => (ready = resolve));
  const say = made.parts.say;
  made.parts.say = (line) => {
    say(line);
    if (line.includes('Ctrl+C')) ready();
  };
  const ended = run(args, made.parts);
  await Promise.race([started, ended.then((code) => assert.fail(`ended with ${code}: ${text(made.seen)}`))]);
  return { ...made, ended };
}

async function refuses(options, why, args = []) {
  const { seen, parts } = fakes(options);
  Object.assign(parts, options.parts);
  assert.equal(await run(args, parts), 1);
  assert.match(text(seen), why);
  noListener(seen);
  return seen;
}

test('an argument ends with 1 and starts nothing', async () => {
  const seen = await refuses({}, /use: node tools\/dev\.mjs/, ['--fast']);
  assert.deepEqual(seen.events, []);
});

test('without Mailpit it says how to install it, and builds and starts nothing', async () => {
  const seen = await refuses({ parts: { exists: () => false } }, /Mailpit is missing.*bash tools\/get-tools\.sh mailpit/);
  assert.deepEqual(seen.events, []);
});

for (const [what, port] of Object.entries(ports)) {
  test(`with the port of ${what} in use it names the port, and builds and starts nothing`, async () => {
    const seen = await refuses({ taken: [port] }, new RegExp(`Port ${port} .*in use.*nothing was started`));
    assert.deepEqual(seen.events, []);
  });
}

test('a port that is taken during the build starts nothing', async () => {
  const seen = await refuses({ takenByTheBuild: [ports.smtp] }, /Port 1025 .*in use/);
  assert.deepEqual(seen.events, ['build']);
});

test('an app that does not build starts nothing', async () => {
  const seen = await refuses({ built: false }, /did not build/);
  assert.deepEqual(seen.events, ['build']);
});

test('it builds, starts the test inbox and then the app, names both addresses and ends with 0 on Ctrl+C', async () => {
  const { seen, ended } = await up();
  assert.deepEqual(seen.events, ['build', 'inbox starts', 'app starts']);
  assert.match(text(seen), /http:\/\/127\.0\.0\.1:8025/);
  assert.match(text(seen), /https:\/\/localhost:7116/);

  signal(seen, 'SIGINT');

  assert.equal(await ended, 0);
  assert.deepEqual([seen.kills.app.length, seen.kills.inbox.length], [1, 1]);
  noListener(seen);
});

test('the test inbox listens on this PC only, starts empty in a folder of its own and passes nothing on', async () => {
  const { seen, parts, ended } = await up();
  const { args, options } = seen.starts.inbox;
  assert.deepEqual(args.slice(0, 4), ['--smtp', '127.0.0.1:1025', '--listen', '127.0.0.1:8025']);
  assert.ok(!args.includes('--database'));
  assert.equal(options.env.MP_SMTP_RELAY_ALL, undefined);
  assert.equal(options.env.TEMP, options.cwd);
  assert.equal(options.env.TMP, options.cwd);
  assert.ok(options.cwd.startsWith(join(parts.temp, 'olmcp-dev-')));
  assert.ok(existsSync(options.cwd));

  signal(seen, 'SIGINT');
  await ended;

  assert.equal(existsSync(options.cwd), false, 'the folder of the inbox is removed');
});

// A temp folder with what an ended run leaves behind, and with things that are not ours.
function leftBehind() {
  const temp = temporary();
  const outside = temporary();
  writeFileSync(join(outside, 'kept'), 'kept');
  const folder = (...path) => {
    mkdirSync(join(temp, ...path), { recursive: true });
    writeFileSync(join(temp, ...path, 'email'), 'an old email');
  };
  folder('olmcp-dev-old');
  symlinkSync(outside, join(temp, 'olmcp-dev-old', 'inside'), 'junction');
  folder('olmcp-development');
  folder('another', 'olmcp-dev-deeper');
  writeFileSync(join(temp, 'olmcp-dev-file'), 'a file');
  symlinkSync(outside, join(temp, 'olmcp-dev-link'), 'junction');
  return { temp, outside };
}

const names = (folder) => readdirSync(folder).sort();
const notOurs = ['another', 'olmcp-dev-file', 'olmcp-dev-link', 'olmcp-development'];

test('it first removes the folders that earlier runs left behind, nothing else, and follows no link', async () => {
  const { temp, outside } = leftBehind();
  const { seen, ended } = await up({ temp });

  assert.equal(existsSync(join(temp, 'olmcp-dev-old')), false);
  signal(seen, 'SIGINT');
  assert.equal(await ended, 0);

  assert.deepEqual(names(temp), notOurs);
  assert.ok(existsSync(join(temp, 'another', 'olmcp-dev-deeper', 'email')));
  assert.equal(readFileSync(join(outside, 'kept'), 'utf8'), 'kept');
});

for (const [when, options] of [
  ['at the start', { taken: [ports.smtp] }],
  ['during the build', { takenByTheBuild: [ports.smtp] }],
]) {
  test(`with a port taken ${when}, the folders of another run stay`, async () => {
    const { temp } = leftBehind();

    await refuses({ ...options, temp }, /in use/);

    assert.deepEqual(names(temp), [...notOurs, 'olmcp-dev-old'].sort());
  });
}

test('the app is started as F5 starts it, with its mail pointed at the test inbox for its process only', async () => {
  const before = { ...process.env };
  const { seen, parts, ended } = await up();
  const { program, args, options } = seen.starts.app;
  assert.deepEqual([program, args, options.cwd], ['app-program', ['OLMCP.Server.dll'], 'the project']);
  const env = options.env;
  assert.equal(env.ASPNETCORE_ENVIRONMENT, 'Development');
  assert.equal(env.ASPNETCORE_URLS, launch.urls);
  assert.deepEqual(
    Object.fromEntries(Object.entries(env).filter(([name]) => /^mail__/i.test(name))),
    {
      Mail__Host: '127.0.0.1',
      Mail__Port: '1025',
      Mail__Security: 'none',
      Mail__From: 'parish@example.test',
      // Empty, so that a sign-in from the user secrets is not used for the test inbox.
      Mail__User: '',
      Mail__Password: '',
    },
  );
  assert.equal(env.PATH, 'somewhere');
  assert.equal(parts.env.Mail__User, 'planted-user', 'the variables of the caller stay as they were');
  assert.deepEqual({ ...process.env }, before);
  // No command for a database, and nothing is read from the keyboard.
  assert.equal(options.stdio[0], 'ignore');
  assert.equal(seen.starts.inbox.options.stdio[0], 'ignore');

  signal(seen, 'SIGINT');
  await ended;
});

for (const [first, other] of [
  ['inbox', 'app'],
  ['app', 'inbox'],
]) {
  test(`when the ${first} ends, the ${other} is stopped and it ends with 1`, async () => {
    const { seen, ended } = await up();

    seen.children[first].end();

    assert.equal(await ended, 1);
    assert.deepEqual([seen.kills[first].length, seen.kills[other].length], [0, 1]);
    assert.match(text(seen), first === 'app' ? /the app ended/ : /the test inbox ended/);
    noListener(seen);
  });
}

test('a Ctrl+C that ends the programs before it is seen here still ends with 0', async () => {
  const { seen, ended } = await up();

  seen.children.app.end();
  seen.children.inbox.end();
  await nextTurn();
  signal(seen, 'SIGINT');

  assert.equal(await ended, 0);
  assert.doesNotMatch(text(seen), /ended/);
});

test('programs that end by themselves after Ctrl+C are not stopped by force', async () => {
  const { seen, ended } = await up();

  signal(seen, 'SIGINT');
  seen.children.app.end();
  seen.children.inbox.end();

  assert.equal(await ended, 0);
  assert.deepEqual([seen.kills.app, seen.kills.inbox], [[], []]);
});

test('a test inbox that ends before it answers means that the app is not started', async () => {
  const seen = await refuses({ endsAtOnce: 'inbox' }, /the test inbox ended before it answered/);
  assert.deepEqual(seen.events, ['build', 'inbox starts']);
});

test('an app that ends before it answers stops the test inbox', async () => {
  const seen = await refuses({ endsAtOnce: 'app' }, /the app ended before it answered/);
  assert.equal(seen.events.at(-1), 'inbox is stopped');
});

for (const [name, what] of [
  ['inbox', 'the test inbox'],
  ['app', 'the app'],
]) {
  test(`${what} that never answers is stopped after a time limit`, async () => {
    const seen = await refuses({ silent: name }, new RegExp(`${what} did not answer`));
    assert.equal(seen.kills[name].length, 1);
  });
}

test('the addresses and ports are those of the launch profile and of the dev server', () => {
  const read = profile();
  assert.equal(read.env.ASPNETCORE_ENVIRONMENT, 'Development');
  assert.deepEqual(read.ports, { app: 7116, plain: 5019, client: 65319 });
  for (const address of read.urls.split(';')) assert.equal(new URL(address).hostname, 'localhost');
});

// From here on the two programs are real ones: small node programs that stand in, on ports of their own.
const standIn = (name, body) => {
  const file = join(scratch, `${name}.mjs`);
  writeFileSync(file, `import { writeFileSync } from 'node:fs';\nimport { createServer } from 'node:net';\n${body}`);
  return file;
};

const inboxFile = standIn(
  'inbox',
  `
    const port = (name) => Number(process.argv[process.argv.indexOf(name) + 1].split(':')[1]);
    for (const name of ['--smtp', '--listen']) createServer().listen(port(name), '127.0.0.1');
    writeFileSync(process.env.STAND_IN, String(process.pid));
  `,
);
const appFile = standIn(
  'app',
  `
    createServer().listen(Number(new URL(process.env.ASPNETCORE_URLS).port), '127.0.0.1');
    writeFileSync(process.env.STAND_IN_APP, JSON.stringify({ pid: process.pid, mail: process.env.Mail__Port }));
  `,
);

// One free port of this PC for each name.
async function freePorts(names) {
  const servers = await Promise.all(
    names.map(
      () =>
        new Promise((listening) => {
          const server = createServer().listen(0, '127.0.0.1', () => listening(server));
        }),
    ),
  );
  const free = Object.fromEntries(names.map((name, index) => [name, servers[index].address().port]));
  await Promise.all(servers.map((server) => new Promise((closed) => server.close(closed))));
  return free;
}

const alive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};

async function real(label) {
  const free = await freePorts(['smtp', 'inbox', 'app', 'plain', 'client']);
  const files = { inbox: join(scratch, `${label}-inbox.pid`), app: join(scratch, `${label}-app.json`) };
  const signals = new EventEmitter();
  const said = [];
  let ready;
  const started = new Promise((resolve) => (ready = resolve));
  const parts = {
    temp: temporary(),
    signals,
    env: { ...process.env, STAND_IN: files.inbox, STAND_IN_APP: files.app },
    mailpit: { program: process.execPath, before: [inboxFile] },
    inboxPorts: { smtp: free.smtp, inbox: free.inbox },
    profile: () => ({
      urls: `http://127.0.0.1:${free.app}`,
      env: {},
      ports: { app: free.app, plain: free.plain, client: free.client },
    }),
    build: async () => true,
    appProgram: () => ({ program: process.execPath, args: [appFile], cwd: scratch }),
    say: (line) => {
      said.push(line);
      if (line.includes('Ctrl+C')) ready();
    },
  };
  return { free, files, signals, said, parts, started };
}

const pids = (files) => [Number(readFileSync(files.inbox, 'utf8')), JSON.parse(readFileSync(files.app, 'utf8')).pid];

async function gone(free) {
  for (const port of Object.values(free)) assert.equal(await answers(port), false, `port ${port} is free again`);
}

test('with real programs, both run, and when one ends the other is gone too', { timeout: 60_000 }, async () => {
  const { free, files, said, parts, started } = await real('ends');
  const ended = run([], parts);
  await started;
  const [inbox, app] = pids(files);
  assert.deepEqual([alive(inbox), alive(app)], [true, true]);
  assert.equal(JSON.parse(readFileSync(files.app, 'utf8')).mail, String(free.smtp));

  process.kill(inbox);

  assert.equal(await ended, 1);
  assert.match(said.join('\n'), /the test inbox ended/);
  assert.deepEqual([alive(inbox), alive(app)], [false, false]);
  await gone(free);
});

test('with real programs, a stop signal ends both', { timeout: 60_000 }, async () => {
  const { free, files, signals, parts, started } = await real('signal');
  // As SIGTERM, which only this process gets, so the command has to stop both itself.
  const ended = run([], parts);
  await started;
  const [inbox, app] = pids(files);

  signals.emit('SIGTERM', 'SIGTERM');

  assert.equal(await ended, 0);
  assert.deepEqual([alive(inbox), alive(app)], [false, false]);
  await gone(free);
});

test('a program that holds one of the ports is left running', { timeout: 60_000 }, async () => {
  const { free, files, said, parts } = await real('taken');
  const other = createServer();
  await new Promise((listening) => other.listen(free.inbox, '127.0.0.1', listening));
  try {
    assert.equal(await run([], parts), 1);
    assert.match(said.join('\n'), new RegExp(`Port ${free.inbox} .*in use`));
    assert.equal(existsSync(files.inbox), false, 'nothing was started');
    assert.equal(await answers(free.inbox), true, 'the other program still answers');
  } finally {
    await new Promise((closed) => other.close(closed));
  }
});

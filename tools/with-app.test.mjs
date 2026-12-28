import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { existsSync, fstatSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { after, test } from 'node:test';
import { run } from './with-app.mjs';

const module = new URL('./with-app.mjs', import.meta.url);
const scratch = mkdtempSync(join(tmpdir(), 'with-app-test-'));
after(() => rmSync(scratch, { recursive: true, force: true }));

const title = '<title>Our Lady of Mt. Carmel Parish</title>';
const script = '<script type="module" crossorigin src="/assets/index-test.js"></script>';
const root = '<div id="root"></div>';
const page = { status: 200, body: title + script + root };
const usual = ['published', '--', 'scan', '--fast'];

// The app, the page, the command, the clock and the stop signals are stand-ins. No .NET and no port.
function fakes({ answers = [false], reads = [page], code = 0, endsEarly = false, endsDuring } = {}) {
  const signals = new EventEmitter();
  const seen = { events: [], said: [], starts: [], commands: [], signals };
  let clock = 0;
  let finish;
  const done = new Promise((resolve) => (finish = resolve));
  if (endsEarly) finish({ code: 134 });
  const parts = {
    signals,
    answers: async () => (answers.length > 1 ? answers.shift() : answers[0]),
    certificate: (folder) => {
      seen.temporary = folder;
      return 'a certificate';
    },
    startApp: (args, env) => {
      seen.events.push('app starts');
      seen.starts.push({ args, env });
      return {
        done,
        kill: () => {
          seen.events.push('app is stopped');
          finish({ code: null });
        },
      };
    },
    readPage: async (ca) => {
      assert.equal(ca, 'a certificate');
      seen.events.push('page is read');
      const next = reads.length > 1 ? reads.shift() : reads[0];
      if (next instanceof Error) throw next;
      return next;
    },
    runCommand: async (command, out) => {
      seen.events.push('command runs');
      seen.commands.push({ command, out });
      endsDuring?.(() => finish({ code: 134 }));
      return code;
    },
    now: () => clock,
    sleep: async (ms) => {
      clock += ms;
    },
    say: (line) => seen.said.push(line),
  };
  return { seen, parts };
}

const refused = () => Object.assign(new Error('not yet'), { code: 'ECONNREFUSED' });

async function refuses(args, options, why) {
  const { seen, parts } = fakes(options);
  assert.equal(await run(args, parts), 70);
  assert.deepEqual(seen.commands, [], 'the command must not run');
  assert.match(seen.said.join('\n'), why);
  noListener(seen);
  return seen;
}

const noListener = (seen) => assert.deepEqual(seen.signals.eventNames(), [], 'no listener is left');

for (const [what, args] of [
  ['nothing', []],
  ['no folder', ['--', 'scan']],
  ['no command', ['published']],
  ['nothing after the two dashes', ['published', '--']],
  ['no two dashes', ['published', 'scan']],
  ['a log without a file', ['published', '--log', '--', 'scan']],
  ['an unknown option', ['published', '--quiet', '--', 'scan']],
]) {
  test(`a call with ${what} ends with 70 and starts nothing`, async () => {
    const seen = await refuses(args, {}, /use: node tools\/with-app\.mjs/);
    assert.deepEqual(seen.events, []);
  });
}

test('an address that already answers ends with 70, and the other program is left alone', async () => {
  const seen = await refuses(usual, { answers: [true] }, /already answers/);
  assert.deepEqual(seen.events, []);
});

test('an address that answers only at the second look ends with 70 and starts nothing', async () => {
  const seen = await refuses(usual, { answers: [false, true] }, /already answers/);
  assert.deepEqual(seen.events, []);
  assert.equal(existsSync(seen.temporary), false, 'the temporary folder is removed');
});

test('the address is asked first, and again after the certificate and right before the start', async () => {
  const { parts } = fakes();
  const order = [];
  for (const name of ['answers', 'certificate', 'startApp']) {
    const part = parts[name];
    parts[name] = (...args) => {
      order.push(name);
      return part(...args);
    };
  }
  assert.equal(await run(usual, parts), 0);
  assert.deepEqual(order, ['answers', 'certificate', 'answers', 'startApp']);
});

test('no certificate ends with 70 and starts nothing', async () => {
  const { seen, parts } = fakes();
  parts.certificate = () => {
    throw new Error('no certificate');
  };
  assert.equal(await run(usual, parts), 70);
  assert.deepEqual([seen.commands, seen.events], [[], []]);
});

test('a log file that cannot be opened ends with 70 and starts nothing', async () => {
  const log = join(scratch, 'no-such-folder', 'run.log');
  const seen = await refuses(['published', '--log', log, '--', 'scan'], {}, /log/);
  assert.deepEqual(seen.events, []);
});

test('an app that ends early ends with 70', async () => {
  await refuses(usual, { endsEarly: true, reads: [refused()] }, /ended early/);
});

test('an app that ends right after its answer ends with 70', async () => {
  await refuses(usual, { endsEarly: true }, /ended early/);
});

test('no answer within 60 seconds ends with 70 and stops the app', async () => {
  const seen = await refuses(usual, { reads: [refused()] }, /60 seconds.*ECONNREFUSED/);
  assert.equal(seen.events.at(-1), 'app is stopped');
});

for (const [what, answer] of [
  ['an error status', { ...page, status: 500 }],
  ['a redirect', { ...page, status: 307 }],
  ['another page', { status: 200, body: `<title>Error</title>${script}${root}` }],
  ['a "Coming soon" page, with the parish name and no script', { status: 200, body: `${title}<h1>Coming soon</h1>` }],
  ['a page without the start element', { status: 200, body: title + script }],
  ['a page without a script of the app', { status: 200, body: title + root }],
]) {
  test(`${what} ends with 70 and stops the app`, async () => {
    const seen = await refuses(usual, { reads: [answer] }, /not the page of the parish/);
    assert.equal(seen.events.at(-1), 'app is stopped');
  });
}

test('the command runs once while the app is up, and the app is stopped after it', async () => {
  const { seen, parts } = fakes({ reads: [refused(), refused(), page] });
  assert.equal(await run(usual, parts), 0);
  assert.deepEqual(seen.events, [
    'app starts',
    'page is read',
    'page is read',
    'page is read',
    'command runs',
    'app is stopped',
  ]);
  assert.deepEqual(seen.commands, [{ command: ['scan', '--fast'], out: undefined }]);
  noListener(seen);
});

test('the script ends with the code of a command that failed, and still stops the app', async () => {
  const { seen, parts } = fakes({ code: 3 });
  assert.equal(await run(usual, parts), 3);
  assert.equal(seen.events.at(-1), 'app is stopped');
});

const endedFirst = (code) => [`with-app: the app ended before the command did (the command ended with ${code})`];

for (const code of [0, 1, 3]) {
  test(`an app that ends while the command runs ends with 70, also when the command ends with ${code}`, async () => {
    const { seen, parts } = fakes({ code, endsDuring: (end) => end() });
    assert.equal(await run(usual, parts), 70);
    assert.deepEqual(seen.said, endedFirst(code));
    assert.equal(seen.events.at(-1), 'app is stopped');
  });
}

test('an end of the app that arrives just after the end of the command counts too', async () => {
  const { seen, parts } = fakes({ endsDuring: (end) => setImmediate(end) });
  assert.equal(await run(usual, parts), 70);
  assert.deepEqual(seen.said, endedFirst(0));
});

test('a command that cannot start still stops the app', async () => {
  const { seen, parts } = fakes();
  parts.runCommand = async () => {
    throw Object.assign(new Error('no such program'), { code: 'ENOENT' });
  };
  assert.equal(await run(usual, parts), 70);
  assert.equal(seen.events.at(-1), 'app is stopped');
  assert.match(seen.said.join('\n'), /ENOENT/);
});

// As process does it: the signal comes with its name.
const signal = (seen, name) => seen.signals.emit(name, name);
const stoppedBy = (name) => [`with-app: stopped by ${name}`];
const log = join(scratch, 'stopped.log');
const logged = ['published', '--log', log, '--', 'scan'];

function cleanedUp(seen) {
  assert.equal(existsSync(seen.temporary), false, 'the temporary folder is removed');
  noListener(seen);
}

for (const name of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
  test(`${name} while the command runs stops the app once, lets the command end, and ends with 70`, async () => {
    const { seen, parts } = fakes();
    let out;
    parts.runCommand = async (command, file) => {
      out = file;
      seen.events.push('command runs');
      signal(seen, name);
      await new Promise((later) => setImmediate(later));
      seen.events.push('command ends');
      return 0;
    };

    assert.equal(await run(logged, parts), 70);

    assert.deepEqual(seen.events, ['app starts', 'page is read', 'command runs', 'app is stopped', 'command ends']);
    assert.deepEqual(seen.said, stoppedBy(name));
    assert.throws(() => fstatSync(out), { code: 'EBADF' }, 'the log file is closed');
    cleanedUp(seen);
  });

  test(`${name} while the helper waits for the page stops the app, and the command never starts`, async () => {
    const { seen, parts } = fakes();
    parts.readPage = async () => {
      seen.events.push('page is read');
      if (seen.events.length === 3) signal(seen, name);
      throw refused();
    };

    assert.equal(await run(usual, parts), 70);

    assert.deepEqual(seen.events, ['app starts', 'page is read', 'page is read', 'app is stopped']);
    assert.deepEqual([seen.commands, seen.said], [[], stoppedBy(name)]);
    cleanedUp(seen);
  });

  test(`${name} before the app starts ends with 70, and the app never starts`, async () => {
    const { seen, parts } = fakes();
    const { certificate } = parts;
    parts.certificate = (folder) => {
      signal(seen, name);
      return certificate(folder);
    };

    assert.equal(await run(usual, parts), 70);

    assert.deepEqual([seen.events, seen.said], [[], stoppedBy(name)]);
    cleanedUp(seen);
  });
}

for (const [at, look] of [
  [1, 'first'],
  [2, 'second'],
]) {
  test(`a stop signal during the ${look} look at the address starts no app`, async () => {
    const { seen, parts } = fakes();
    let looks = 0;
    parts.answers = async () => {
      if (++looks === at) signal(seen, 'SIGTERM');
      return false;
    };

    assert.equal(await run(usual, parts), 70);

    assert.deepEqual([seen.events, seen.said], [[], stoppedBy('SIGTERM')]);
    noListener(seen);
  });
}

test('a signal that arrives with the page of the parish still keeps the command from starting', async () => {
  const { seen, parts } = fakes();
  parts.readPage = async () => {
    signal(seen, 'SIGINT');
    return page;
  };

  assert.equal(await run(usual, parts), 70);

  assert.deepEqual([seen.commands, seen.said], [[], stoppedBy('SIGINT')]);
  assert.deepEqual(seen.events, ['app starts', 'app is stopped']);
  cleanedUp(seen);
});

test('of two signals the first one is named, and the app is stopped once', async () => {
  const { seen, parts } = fakes({
    endsDuring: () => {
      signal(seen, 'SIGHUP');
      signal(seen, 'SIGTERM');
    },
  });

  assert.equal(await run(usual, parts), 70);

  assert.deepEqual(seen.said, stoppedBy('SIGHUP'));
  assert.equal(seen.events.filter((event) => event === 'app is stopped').length, 1);
  cleanedUp(seen);
});

test('a signal while the app is stopped after a good command still ends with 70', async () => {
  const { seen, parts } = fakes();
  const { startApp } = parts;
  parts.startApp = (...args) => {
    const app = startApp(...args);
    return {
      done: app.done,
      kill: () =>
        setImmediate(() => {
          signal(seen, 'SIGINT');
          app.kill();
        }),
    };
  };

  assert.equal(await run(usual, parts), 70);

  assert.deepEqual(seen.said, stoppedBy('SIGINT'));
  assert.equal(seen.events.filter((event) => event === 'app is stopped').length, 1);
  cleanedUp(seen);
});

test('the published app starts as in the browser tests, with no database and its own log folder', async () => {
  const { seen, parts } = fakes();
  await run(usual, parts);
  const [{ args, env }] = seen.starts;
  const folder = resolve('published');
  assert.deepEqual(args, [join(folder, 'OLMCP.Server.dll'), '--contentRoot', folder]);
  assert.equal(env.ASPNETCORE_ENVIRONMENT, 'Production');
  assert.equal(env.ASPNETCORE_URLS, 'https://127.0.0.1:7218');
  assert.equal(
    env.ConnectionStrings__AppDb,
    'Server=127.0.0.1,1;Database=no-such-database;Integrated Security=true;Connect Timeout=2',
  );
  assert.equal(env.Logs__Folder, join(seen.temporary, 'logs'));
  assert.equal(env.Preview__Lock, 'off');
  assert.ok(seen.temporary.startsWith(tmpdir()));
  assert.equal(existsSync(seen.temporary), false, 'the temporary folder is removed');
});

const standIn = '() => ({ done, kill: () => finish({ code: null }) })';

// A real command beside a stand-in app, in a process of its own, so that its console can be read.
function runBeside(args, startApp = standIn) {
  const source = `
    import { spawn } from 'node:child_process';
    import { writeFileSync } from 'node:fs';
    import { run, runCommand } from ${JSON.stringify(module.href)};
    let finish;
    const done = new Promise((resolve) => (finish = resolve));
    process.exitCode = await run(${JSON.stringify(args)}, {
      answers: async () => false,
      certificate: () => '',
      startApp: ${startApp},
      readPage: async () => (${JSON.stringify(page)}),
      runCommand,
    });
  `;
  return spawnSync(process.execPath, ['--input-type=module', '-e', source], { encoding: 'utf8', timeout: 60_000 });
}

// The word is put together by the command, so it is in no argument.
const speaks = "console.log(['plan','ted'].join('')); console.error(['ha','lf'].join('')); process.exitCode = 4";

test('with --log the output of the command goes to the file and none of it to the console', () => {
  const log = join(scratch, 'run.log');
  const done = runBeside(['published', '--log', log, '--', process.execPath, '-e', speaks]);
  assert.equal(done.status, 4, done.stderr);
  const written = readFileSync(log, 'utf8');
  assert.match(written, /planted/);
  assert.match(written, /half/);
  assert.doesNotMatch(done.stdout + done.stderr, /planted|half/);
});

test('without --log the output of the command goes to the console', () => {
  const done = runBeside(['published', '--', process.execPath, '-e', speaks]);
  assert.equal(done.status, 4, done.stderr);
  assert.match(done.stdout, /planted/);
  assert.match(done.stderr, /half/);
});

test('a program that does not exist ends with 70', () => {
  const done = runBeside(['published', '--', 'no-such-program-for-this-test']);
  assert.equal(done.status, 70, done.stderr);
  assert.match(done.stderr, /ENOENT/);
});

test('by default a stop signal of the process of the helper counts', () => {
  const startApp = `() => {
    process.emit('SIGTERM', 'SIGTERM');
    return (${standIn})();
  }`;
  const done = runBeside(['published', '--', process.execPath, '-e', ''], startApp);
  assert.equal(done.status, 70, done.stderr);
  assert.match(done.stderr, /stopped by SIGTERM/);
});

test('a real app that ends before a real command does ends with 70', () => {
  const file = join(scratch, 'app.pid');
  const startApp = `() => {
    const child = spawn(process.execPath, ['-e', ''], { stdio: 'ignore' });
    writeFileSync(${JSON.stringify(file)}, String(child.pid));
    const ended = new Promise((resolve) => child.once('exit', (code) => resolve({ code })));
    return { done: ended, kill: () => child.kill() };
  }`;
  // Ends with 0 when the app is gone, and with 9 if it is still there after 30 seconds.
  const waits = `
    const pid = Number(require('node:fs').readFileSync(process.argv[1], 'utf8'));
    const deadline = Date.now() + 30_000;
    const timer = setInterval(() => {
      try {
        process.kill(pid, 0);
        if (Date.now() < deadline) return;
        process.exitCode = 9;
      } catch {}
      clearInterval(timer);
    }, 20);
  `;
  const done = runBeside(['published', '--', process.execPath, '-e', waits, file], startApp);
  assert.equal(done.status, 70, done.stderr);
  assert.match(done.stderr, /the app ended before the command did \(the command ended with 0\)/);
});

test('the certificate check is never switched off', () => {
  assert.doesNotMatch(readFileSync(module, 'utf8'), /rejectUnauthorized|NODE_TLS_REJECT_UNAUTHORIZED/);
});

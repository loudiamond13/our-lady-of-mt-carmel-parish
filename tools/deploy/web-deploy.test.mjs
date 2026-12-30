// Every call here goes to a stand-in. The real Web Deploy is never started.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { PassThrough } from 'node:stream';
import { test } from 'node:test';
import { checkPaths } from '../gates/package-content.mjs';
import { judgeListing, webDeploy } from './web-deploy.mjs';

// Ends the process at any try to start msdeploy, so no catch block can hide it.
const guard = `data:text/javascript,${encodeURIComponent(`
  import childProcess from 'node:child_process';
  import { syncBuiltinESMExports } from 'node:module';
  for (const name of ['spawn', 'spawnSync', 'exec', 'execSync', 'execFile', 'execFileSync']) {
    const real = childProcess[name];
    childProcess[name] = (command, ...rest) => {
      if (/msdeploy(\\.exe)?"?$/i.test(String(command))) {
        process.stderr.write('A TEST TRIED TO START THE REAL MSDEPLOY\\n');
        process.exit(97);
      }
      return real(command, ...rest);
    };
  }
  syncBuiltinESMExports();
`)}`;
await import(guard);

const program = 'C:\\fake tools\\msdeploy.exe';
const offline = 'app_offline.htm';
const failedExit = 4294967295;
const keepList = () => JSON.parse(readFileSync(new URL('./keep-list.json', import.meta.url), 'utf8'));

// Made from the keys, so no line of this file looks like a stored login to the secret scan.
const keys = ['server', 'site', 'user', 'password'];
const login = Object.fromEntries(keys.map((key) => [key, `fake-${key}`]));
login.server = 'host.invalid:8172';
const host = { host: login };

// A stand-in for the program. It notes each call, and reads the login file while it is there.
function fakes({ code = 0, output = '', hang = false, found = true, limit } = {}) {
  const calls = [];
  const signals = new EventEmitter();
  const parts = {
    program,
    signals,
    exists: () => found,
    ...(limit && { limit }),
    start: (command, args, options) => {
      const child = new EventEmitter();
      child.stdout = new PassThrough();
      child.stderr = new PassThrough();
      const file = args.map((arg) => /publishSettings="([^"]*)"/.exec(arg)?.[1]).find(Boolean);
      const call = { command, args, options, file, settings: file && readFileSync(file, 'utf8'), killed: false };
      calls.push(call);
      const end = (status) => {
        child.stdout.end();
        child.stderr.end();
        child.emit('close', status);
      };
      child.kill = () => {
        call.killed = true;
        setImmediate(end, null);
        return true;
      };
      if (!hang) {
        setImmediate(() => {
          child.stdout.write(output);
          setImmediate(end, code);
        });
      }
      return child;
    },
  };
  return { calls, signals, parts };
}

function folder(t) {
  const made = mkdtempSync(join(tmpdir(), 'olmcp-web-test-'));
  t.after(() => rmSync(made, { recursive: true, force: true }));
  return made;
}

test('installed says whether the program is there, and starts nothing', () => {
  for (const found of [true, false]) {
    const { calls, parts } = fakes({ found });
    assert.equal(webDeploy(parts).installed(), found);
    assert.equal(calls.length, 0);
  }
});

// Every exported call, once, with the given target.
async function everyCall(deploy, target, source) {
  const page = join(source, offline);
  await deploy.put(target, page, offline);
  await deploy.remove(target, offline);
  await deploy.list(target, source);
  await deploy.list(target, page, offline);
  await deploy.sync(target, source);
  await deploy.has(target, 'keep/marker.txt');
}

const handlesOfflinePage = [true, true, false, true, false, false];
const skipArgs = (args) => args.filter((arg) => arg.startsWith('-skip:'));

test('every call has the checksum option and the keep rules, for both kinds of target', async (t) => {
  const source = folder(t);
  const folderRules = keepList().map((name) => `-skip:Directory="\\\\${name}$"`);
  assert.deepEqual(folderRules, ['-skip:Directory="\\\\logs$"', '-skip:Directory="\\\\keep$"']);
  const offlineRule = '-skip:File="app_offline\\.htm$"';

  for (const target of [host, { folder: folder(t) }]) {
    const { calls, parts } = fakes();
    await everyCall(webDeploy(parts), target, source);
    assert.equal(calls.length, 6);
    calls.forEach((call, index) => {
      assert.ok(call.args.includes('-useChecksum'), `call ${index} has no checksum option`);
      // A call that handles the offline page cannot skip it, or it would do nothing.
      const rules = handlesOfflinePage[index] ? folderRules : [...folderRules, offlineRule];
      assert.deepEqual(skipArgs(call.args), rules, `call ${index}`);
    });
  }
});

test('each call asks for one thing, with quotes around values only', async (t) => {
  const source = folder(t);
  const target = folder(t);
  const page = join(source, offline);
  const { calls, parts } = fakes();
  await everyCall(webDeploy(parts), { folder: target }, source);
  const main = calls.map((call) => call.args.filter((arg) => !/^-(skip:|useChecksum$)/.test(arg)));

  const from = `-source:contentPath="${source}"`;
  const fromPage = `-source:contentPath="${page}"`;
  const to = `-dest:contentPath="${target}"`;
  const toPage = `-dest:contentPath="${join(target, offline)}"`;
  assert.deepEqual(main, [
    ['-verb:sync', fromPage, toPage],
    ['-verb:delete', toPage],
    ['-verb:sync', from, to, '-whatif'],
    ['-verb:sync', fromPage, toPage, '-whatif'],
    ['-verb:sync', from, to],
    ['-verb:dump', `-source:contentPath="${join(target, 'keep/marker.txt')}"`],
  ]);
  for (const call of calls) {
    assert.equal(call.command, program);
    assert.equal(call.options.windowsVerbatimArguments, true);
    assert.equal(call.options.argv0, `"${program}"`);
    assert.notEqual(call.options.shell, true);
  }
});

test('the login goes into a file with escaped values, never on the command line', async (t) => {
  const source = folder(t);
  const odd = `made&up<mark>"word'`;
  const { calls, parts } = fakes();
  await everyCall(webDeploy(parts), { host: { ...login, password: odd } }, source);

  for (const call of calls) {
    assert.equal(
      call.settings,
      '<publishProfile publishMethod="MSDeploy" publishUrl="host.invalid:8172" msdeploySite="fake-site" ' +
        'userName="fake-user" userPWD="made&amp;up&lt;mark&gt;&quot;word&apos;" />',
    );
    const line = call.args.join(' ');
    for (const value of ['host.invalid', 'fake-user', 'made', 'word']) {
      assert.ok(!line.includes(value), `${value} is on the command line`);
    }
  }
  // The site is also the destination path, which the program needs on its command line.
  assert.ok(calls[0].args.includes(`-dest:contentPath="fake-site/${offline}",publishSettings="${calls[0].file}"`));
  assert.ok(
    calls[5].args.includes(`-source:contentPath="fake-site/keep/marker.txt",publishSettings="${calls[5].file}"`),
  );
});

test('no call ever allows an untrusted certificate', async (t) => {
  const source = folder(t);
  for (const target of [host, { folder: folder(t) }]) {
    const { calls, parts } = fakes();
    await everyCall(webDeploy(parts), target, source);
    for (const call of calls) {
      assert.doesNotMatch([...call.args, call.settings ?? ''].join(' '), /allowUntrusted/i);
    }
  }
});

test('a folder as the target needs no login value and no login file', async (t) => {
  const source = folder(t);
  const { calls, parts } = fakes();
  await everyCall(webDeploy(parts), { folder: folder(t) }, source);
  for (const call of calls) {
    assert.equal(call.file, undefined);
    assert.doesNotMatch(call.args.join(' '), /publishSettings|computerName|userName|password/i);
  }
});

test('the login file is gone after a success and after a failure', async (t) => {
  const source = folder(t);
  for (const code of [0, failedExit]) {
    const { calls, parts } = fakes({ code });
    await webDeploy(parts)
      .sync(host, source)
      .catch(() => {});
    assert.equal(calls.length, 1);
    assert.ok(calls[0].settings.startsWith('<publishProfile '));
    assert.equal(existsSync(calls[0].file), false);
    assert.equal(existsSync(dirname(calls[0].file)), false);
  }
});

for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK']) {
  test(`a ${signal} stops the program and removes the login file at once`, async (t) => {
    const source = folder(t);
    const { calls, signals, parts } = fakes({ hang: true });
    const run = webDeploy(parts).sync(host, source);
    const ended = assert.rejects(run, { message: 'Web Deploy was stopped by a signal.' });
    await new Promise((next) => setImmediate(next));
    signals.emit(signal, signal);
    assert.equal(calls[0].killed, true);
    assert.equal(existsSync(calls[0].file), false);
    await ended;
    assert.deepEqual(signals.eventNames(), []);
  });
}

test('an exit code other than 0 is a failure, with its code only when it is known', async (t) => {
  const source = folder(t);
  const cases = [
    ['Error Code: ERROR_USER_UNAUTHORIZED', 'Web Deploy failed (ERROR_USER_UNAUTHORIZED).', 'ERROR_USER_UNAUTHORIZED'],
    ['Error Code: ERROR_MADE_UP_BY_A_TEST', 'Web Deploy failed.', undefined],
    ['', 'Web Deploy failed.', undefined],
  ];
  for (const [output, message, code] of cases) {
    for (const exit of [1, failedExit, null]) {
      const { parts } = fakes({ code: exit, output });
      await assert.rejects(webDeploy(parts).sync(host, source), { message, code });
    }
  }
});

test('taking the offline page down when it is not there is a success', async () => {
  const output = 'Error Code: FileOrFolderNotFound\nMore Information: not there.\n';
  const { parts } = fakes({ code: failedExit, output });
  assert.deepEqual(await webDeploy(parts).remove(host, offline), { added: 0, changed: 0, removed: 0 });
});

test('the same code is a failure for every other call, and beside another code', async (t) => {
  const source = folder(t);
  const notThere = 'Error Code: FileOrFolderNotFound';
  const fails = async (output, call) => {
    const { parts } = fakes({ code: failedExit, output });
    await assert.rejects(call(webDeploy(parts)), /^Error: Web Deploy failed \(/);
  };
  await fails(notThere, (deploy) => deploy.remove(host, 'web.config'));
  await fails(notThere, (deploy) => deploy.put(host, join(source, offline), offline));
  await fails(notThere, (deploy) => deploy.list(host, source));
  await fails(notThere, (deploy) => deploy.sync(host, source));
  await fails(`${notThere}\nError Code: ERROR_USER_UNAUTHORIZED`, (deploy) => deploy.remove(host, offline));
});

test('asking whether a file is there gives yes or no, and fails on anything else', async () => {
  const has = (answer) => webDeploy(fakes(answer).parts).has(host, 'keep/marker.txt');
  assert.equal(await has({}), true);
  assert.equal(await has({ code: failedExit, output: 'Error Code: FileOrFolderNotFound' }), false);
  await assert.rejects(has({ code: failedExit, output: 'Error Code: ERROR_FILE_IN_USE' }), /ERROR_FILE_IN_USE/);
  await assert.rejects(has({ code: failedExit }), /^Error: Web Deploy failed\.$/);
});

test('a sync gives counts of files and nothing else', async (t) => {
  const source = folder(t);
  const output = [
    'Info: Adding directory (fake-site\\assets).',
    'Info: Adding file (fake-site\\assets\\one.js).',
    'Info: Updating file (fake-site\\web.config).',
    'Info: Deleting file (fake-site\\old.txt).',
    'Total changes: 4 (2 added, 1 deleted, 1 updated, 0 parameters changed, 10 bytes copied)',
  ].join('\r\n');
  const { parts } = fakes({ output });
  assert.deepEqual(await webDeploy(parts).sync(host, source), { added: 1, changed: 1, removed: 1 });
});

// The lines that the real program writes for a call on one file.
test('the lines about the path of one file are not counted as files', async (t) => {
  const source = folder(t);
  const totals = (added, deleted) =>
    `Total changes: ${added + deleted} (${added} added, ${deleted} deleted, 0 updated, 0 parameters changed)`;
  const removed = [
    removal('fake-site\\app_offline.htm'),
    removal('fake-site\\app_offline.htm', 'contentPath'),
    removal('MSDeploy.contentPath', 'MSDeploy.contentPath'),
    totals(0, 3),
  ];
  const added = [
    'Info: Adding MSDeploy.contentPath (MSDeploy.contentPath).',
    'Info: Adding virtual path (fake-site\\app_offline.htm)',
    'Info: Adding file (fake-site\\app_offline.htm).',
    totals(3, 0),
  ];
  const run = (lines) => webDeploy(fakes({ output: lines.join('\r\n') }).parts);
  assert.deepEqual(await run(removed).remove(host, offline), { added: 0, changed: 0, removed: 1 });
  assert.deepEqual(await run(added).put(host, join(source, offline), offline), { added: 1, changed: 0, removed: 0 });
});

test('a listing gives the text of the program, for the judge only', async (t) => {
  const source = folder(t);
  const output = 'Total changes: 0 (0 added, 0 deleted, 0 updated, 0 parameters changed, 0 bytes copied)\r\n';
  const { parts } = fakes({ output });
  assert.equal(await webDeploy(parts).list(host, source), output);
});

test('a missing login value stops the run before anything starts and names the setting', async (t) => {
  const source = folder(t);
  for (const key of keys) {
    const setting = `HOST_${key.toUpperCase()}`;
    for (const value of [undefined, '', '  ']) {
      const { calls, parts } = fakes();
      const run = webDeploy(parts).sync({ host: { ...login, [key]: value } }, source);
      await assert.rejects(run, { message: `${setting} is not set.` });
      assert.equal(calls.length, 0);
    }
  }
});

test('a value that could change the command line or the file is refused without showing it', async (t) => {
  const source = folder(t);
  const { calls, parts } = fakes();
  const deploy = webDeploy(parts);
  await assert.rejects(deploy.sync({ host: { ...login, site: 'fake" -allowUntrusted "x' } }, source), {
    message: 'HOST_SITE holds a quote mark or a line break.',
  });
  const broken = { ...login };
  broken.password += '\nsecond line';
  await assert.rejects(deploy.sync({ host: broken }, source), {
    message: 'HOST_PASSWORD holds a line break.',
  });
  await assert.rejects(deploy.sync({ folder: 'bad"folder' }, source), {
    message: 'A folder name holds a quote mark or a line break.',
  });
  for (const target of [{}, { host: login, folder: source }, undefined]) {
    await assert.rejects(deploy.sync(target, source), { message: 'Name one target: the host or a folder.' });
  }
  assert.equal(calls.length, 0);
});

test('a machine without the program gets one sentence and nothing else', async (t) => {
  const source = folder(t);
  for (const target of [host, { folder: folder(t) }]) {
    const { calls, parts } = fakes({ found: false });
    await assert.rejects(webDeploy(parts).sync(target, source), { message: 'Web Deploy is not on this machine.' });
    assert.equal(calls.length, 0);
  }
});

test('a program that takes too long is stopped', async (t) => {
  const source = folder(t);
  const { calls, parts } = fakes({ hang: true, limit: { time: 20, size: 1000 } });
  await assert.rejects(webDeploy(parts).sync(host, source), { message: 'Web Deploy took too long.' });
  assert.equal(calls[0].killed, true);
  assert.equal(existsSync(calls[0].file), false);
});

test('a program that writes too much is stopped', async (t) => {
  const source = folder(t);
  const { calls, parts } = fakes({ output: 'x'.repeat(2000), limit: { time: 60_000, size: 1000 } });
  await assert.rejects(webDeploy(parts).sync(host, source), { message: 'Web Deploy wrote too much.' });
  assert.equal(calls[0].killed, true);
});

test('a program that cannot be started gives no path and no command line', async (t) => {
  const source = folder(t);
  const starts = [
    () => {
      throw Object.assign(new Error(`spawn ${program} EACCES`), { code: 'EACCES' });
    },
    (command) => {
      const child = new EventEmitter();
      child.stdout = new PassThrough();
      child.stderr = new PassThrough();
      child.kill = () => false;
      setImmediate(() => {
        child.emit('error', Object.assign(new Error(`spawn ${command} ENOENT`), { code: 'ENOENT' }));
        child.emit('close', -4058);
      });
      return child;
    },
  ];
  for (const start of starts) {
    const { parts } = fakes();
    await assert.rejects(webDeploy({ ...parts, start }).sync(host, source), (error) => {
      assert.equal(error.message, 'Web Deploy could not be started.');
      assert.equal(error.code, undefined);
      assert.equal(error.cause, undefined);
      return true;
    });
  }
});

test('with the real way of starting, changes come from the output and codes from both streams', async (t) => {
  const source = folder(t);
  const real = (standIn) => {
    const start = (command, args, options) => spawn(process.execPath, ['-e', standIn], { stdio: options.stdio });
    return webDeploy({ program, exists: () => true, start }).sync({ folder: folder(t) }, source);
  };
  const changes = "console.log('Info: Adding file (a).');console.error('Info: Adding file (b).')";
  assert.deepEqual(await real(changes), { added: 1, changed: 0, removed: 0 });
  const failure = "console.error('Error Code: ERROR_FILE_IN_USE');process.exitCode=1";
  await assert.rejects(real(failure), { code: 'ERROR_FILE_IN_USE' });
});

// Runs in a process of its own, so everything that would reach a log is seen.
const driver = `
  import { spawn } from 'node:child_process';
  import { inspect } from 'node:util';
  const { webDeploy } = await import(process.env.MODULE);
  const standIn = 'process.stdout.write(process.env.SAY);process.stderr.write(process.env.SAY);process.exitCode=Number(process.env.CODE)';
  const start = (command, args, options) => spawn(process.execPath, ['-e', standIn], { stdio: options.stdio });
  const deploy = webDeploy({ program: 'msdeploy-stand-in', exists: () => true, start });
  const target = { host: JSON.parse(process.env.LOGIN) };
  const calls = {
    put: () => deploy.put(target, process.env.SOURCE, 'app_offline.htm'),
    remove: () => deploy.remove(target, 'app_offline.htm'),
    list: async () => typeof (await deploy.list(target, process.env.SOURCE)),
    sync: () => deploy.sync(target, process.env.SOURCE),
    has: () => deploy.has(target, 'keep/marker.txt'),
  };
  for (const [name, call] of Object.entries(calls)) {
    try {
      console.log(name, 'gave', JSON.stringify(await call()));
    } catch (error) {
      console.log(name, 'threw', error.message, inspect(error, { depth: 9, showHidden: true }));
    }
  }
`;

const planted = ['zebrahost', 'quokkasite', 'otterlogin', 'walrusword'];
const plantedLogin = {
  server: `https://${planted[0]}.invalid:8172/msdeploy.axd`,
  site: planted[1],
  user: planted[2],
  password: planted[3],
};
const told = [
  `Info: Using ID for connections to the remote server ${planted[0]}.invalid.`,
  `Info: Adding file (${planted[1].toUpperCase()}\\app\\${planted[2]}.txt).`,
  `Info: Deleting file (C:\\h\\${planted[1]}\\${planted[3]}).`,
  `User ${planted[2]} with ${planted[3]} at https://Zebrahost.invalid:8172 (ZEBRAHOST).`,
].join('\r\n');

const outcomes = {
  success: {
    code: 0,
    say: `${told}\r\nTotal changes: 2 (1 added, 1 deleted, 0 updated, 0 parameters changed)\r\n`,
    expected: /sync gave \{"added":1,"changed":0,"removed":1\}/,
  },
  'a failed login': {
    code: -1,
    say: `${told}\r\nError Code: ERROR_USER_UNAUTHORIZED\r\n`,
    expected: /sync threw Web Deploy failed \(ERROR_USER_UNAUTHORIZED\)\./,
  },
  'a failed connection': {
    code: -1,
    say: `${told}\r\nError Code: ERROR_COULD_NOT_CONNECT_TO_REMOTESVC\r\n`,
    expected: /sync threw Web Deploy failed \(ERROR_COULD_NOT_CONNECT_TO_REMOTESVC\)\./,
  },
  'a certificate error': {
    code: -1,
    say: `${told}\r\nError Code: ERROR_CERTIFICATE_VALIDATION_FAILED\r\n`,
    expected: /sync threw Web Deploy failed \(ERROR_CERTIFICATE_VALIDATION_FAILED\)\./,
  },
};

// Every run of five letters, so a changed spelling or a part of a name is found too.
const parts = planted.flatMap((name) => Array.from({ length: name.length - 4 }, (_, at) => name.slice(at, at + 5)));

for (const [outcome, { code, say, expected }] of Object.entries(outcomes)) {
  test(`no planted name reaches the log after ${outcome}`, (t) => {
    const source = folder(t);
    const env = {
      ...process.env,
      MODULE: new URL('./web-deploy.mjs', import.meta.url).href,
      SOURCE: source,
      LOGIN: JSON.stringify(plantedLogin),
      SAY: say,
      CODE: String(code),
    };
    const run = spawnSync(process.execPath, ['--input-type=module', '-e', driver], { env, encoding: 'utf8' });
    const log = `${run.stdout}${run.stderr}`;
    assert.equal(run.status, 0, log);
    assert.match(log, expected);
    for (const part of parts) assert.ok(!log.toLowerCase().includes(part), `"${part}" is in the log`);
  });
}

test('no kept name can be part of a package', () => {
  for (const name of [...keepList(), offline]) {
    const path = name === offline ? `app/${name}` : `app/${name}/`;
    for (const tried of [path, path.replace('app/', 'app/wwwroot/').toUpperCase().replace('APP/', 'app/')]) {
      const refused = checkPaths([tried]).filter((finding) => finding.message === 'not allowed in the package');
      assert.equal(refused.length, 1, tried);
    }
  }
});

const removal = (path, kind = 'file') => `Info: Deleting ${kind} (${path}).`;

// A dry listing as the program writes it, with its line of totals.
function listing(lines, deleted = lines.filter((line) => line.startsWith('Info: Deleting')).length) {
  const totals = `(0 added, ${deleted} deleted, 0 updated, 0 parameters changed, 0 bytes copied)`;
  return [...lines, `Total changes: ${lines.length} ${totals}`, ''].join('\r\n');
}

const stays = { message: 'The dry listing removes something that must stay.' };
const unreadable = { message: 'The dry listing could not be read.' };

test('a listing that removes keep/marker.txt stops the deploy', () => {
  assert.throws(() => judgeListing(listing([removal('fake-site/keep/marker.txt')]), 100), stays);
});

test('a removal of anything kept stops the deploy, in any letter case and with either slash', () => {
  const kept = [
    removal('fake-site\\keep\\marker.txt'),
    removal('fake-site/KEEP/deeper/key.xml'),
    removal('fake-site\\Keep', 'directory'),
    removal('fake-site\\logs', 'dirPath'),
    removal('C:\\host\\fake-site\\Logs\\app.log', 'filePath'),
    removal('fake-site/wwwroot/logs/old.log'),
    removal('fake-site\\app_offline.htm'),
    removal('fake-site/App_Offline.HTM', 'filePath'),
    removal('keep'),
  ];
  for (const line of kept) {
    assert.throws(() => judgeListing(listing([removal('fake-site\\old.txt'), line]), 100), stays, line);
  }
});

test('a name that only looks like a kept one is removed like any other', () => {
  const lines = ['fake-site\\keeper.txt', 'fake-site\\catalogs\\a.js', 'fake-site\\app_offline.htm.old'];
  assert.equal(judgeListing(listing(lines.map((path) => removal(path))), 100).removed, 3);
});

test('adding or changing a kept path is not a removal', () => {
  const lines = ['Info: Adding file (fake-site\\keep\\marker.txt).', 'Info: Updating file (fake-site\\logs\\a.log).'];
  assert.deepEqual(judgeListing(listing(lines), 100), { added: 1, changed: 1, removed: 0 });
});

test('more removals than half the files of the new package stop the deploy, and exactly half passes', () => {
  const removals = (count) => listing(Array.from({ length: count }, (_, at) => removal(`fake-site\\old-${at}.js`)));
  for (const [files, most] of [
    [4, 2],
    [5, 2],
    [100, 50],
    [1, 0],
  ]) {
    assert.equal(judgeListing(removals(most), files).removed, most);
    assert.throws(() => judgeListing(removals(most + 1), files), {
      message: `The dry listing removes ${most + 1} files, too many for a package of ${files}.`,
    });
  }
});

test('only files count toward the limit', () => {
  const lines = [removal('fake-site\\a'), removal('fake-site\\b'), removal('fake-site\\c', 'directory')];
  assert.equal(judgeListing(listing(lines), 4).removed, 2);
});

test('a listing with no change at all passes, and the result holds only numbers', () => {
  assert.deepEqual(judgeListing(listing([]), 10), { added: 0, changed: 0, removed: 0 });
  const lines = [
    'Info: Using ID for connections to the remote server.',
    'Info: Adding directory (fake-site\\assets).',
    'Info: Adding file (fake-site\\assets\\new (1).js).',
    'Info: Updating file (fake-site\\web.config).',
    removal('fake-site\\old (copy).js'),
  ];
  assert.deepEqual(judgeListing(listing(lines), 10), { added: 1, changed: 1, removed: 1 });
});

test('an empty or unreadable listing stops the deploy', () => {
  const totals = 'Total changes: 1 (0 added, 1 deleted, 0 updated, 0 parameters changed, 0 bytes copied)';
  const cases = [
    undefined,
    '',
    '\r\n',
    'Info: Adding file (fake-site\\a).',
    'Total changes: 3',
    `${listing([])}${listing([])}`,
    totals,
    listing([removal('fake-site\\a')], 2),
    listing(['Info: Deleting something of a new shape'], 0),
    listing(['Info: Deleting file fake-site\\keep\\marker.txt'], 1),
  ];
  for (const text of cases) assert.throws(() => judgeListing(text, 100), unreadable, JSON.stringify(text));
});

test('without the number of files of the new package nothing passes', () => {
  for (const files of [undefined, 0, -1, 1.5, Number.NaN, '100']) {
    assert.throws(() => judgeListing(listing([]), files), {
      message: 'The number of files of the new package is missing.',
    });
  }
});

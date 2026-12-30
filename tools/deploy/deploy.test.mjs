// The host, the clock and the requests are stand-ins. The real Web Deploy is never started.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { PassThrough } from 'node:stream';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { machine, run } from './deploy.mjs';
import { waitForDown, waitForHealth } from './wait-for-health.mjs';
import { judgeListing, webDeploy, WebDeployError } from './web-deploy.mjs';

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

const offlinePage = 'app_offline.htm';
const marker = 'keep/marker.txt';
const planted = 'planted-name.invalid';
const notChanged = 'The website was not changed.';
const offlineNow = 'The website is offline. Deploy an earlier package.';
const notUpAgain =
  'The offline page could not be put up again. The website may be online with a version that does not ' +
  'work. Run the action offline, or put app_offline.htm into the site folder by hand.';

// Made from the keys, so no line of this file looks like a stored login to the secret scan.
const keys = ['server', 'site', 'user', 'password'];
const login = Object.fromEntries(keys.map((key) => [`HOST_${key.toUpperCase()}`, `fake-${key}.invalid`]));
const env = (action, more) => ({
  ...login,
  DEPLOY_ACTION: action,
  DEPLOY_DATABASE_SCRIPT: 'true',
  SITE_ADDRESS: `https://${planted}`,
  ...more,
});

// What the program or the system would say. None of it may reach the log.
const hostError = () => new WebDeployError('Web Deploy failed (ERROR_FILE_IN_USE).', 'ERROR_FILE_IN_USE');
const systemError = () => Object.assign(new Error(`could not reach https://${planted}`), { code: 'ECONNRESET' });

// A stand-in for the host: what visitors would get, and every call in order.
// `fails` says how many calls of a name fail. `during` runs inside a call, before it fails or works.
function standIn(options = {}) {
  const { fails = {}, during = {}, down = 'down', health = 'healthy' } = options;
  const site = { page: options.page ?? 'down', app: 'old', marker: options.marker ?? true };
  const left = { ...fails };
  const calls = [];
  const lines = [];
  const pauses = [];
  const signals = new EventEmitter();
  const call = (name, work, broken) => {
    calls.push(name);
    during[name]?.(signals);
    if (left[name] > 0) {
      left[name] -= 1;
      broken?.();
      throw (options.error ?? hostError)();
    }
    return work?.();
  };
  const steps = {
    installed: () => call('installed', () => options.installed ?? true),
    files: () => call('files', () => options.files ?? 12),
    has: async (target, name) => call(`has ${name}`, () => (name === marker ? site.marker : site.page === 'up')),
    list: async (target, source, name) => call(`list ${name ?? 'app'}`, () => 'a listing'),
    judge: () => call('judge', () => ({ added: 3, changed: 2, removed: 1 })),
    put: async () =>
      call(
        'put',
        () => {
          site.page = 'up';
        },
        () => {
          if (options.pageArrives) site.page = 'up';
        },
      ),
    sync: async () =>
      call(
        'sync',
        () => {
          site.app = 'new';
          if (options.removesMarker) site.marker = false;
          return { added: 3, changed: 2, removed: 1 };
        },
        () => {
          site.app = 'half';
        },
      ),
    remove: async () =>
      call('remove', () => {
        site.page = 'down';
        return { added: 0, changed: 0, removed: 1 };
      }),
    waitForDown: async (address, { stop }) => call('down', () => (stop.aborted ? 'healthy' : down)),
    waitForHealth: async (address, { stop }) => call('health', () => (stop.aborted ? 'no answer' : health)),
    sleep: async (ms) => {
      pauses.push(ms);
    },
    say: (line) => lines.push(line),
    signals,
  };
  return { steps, calls, lines, pauses, signals, site };
}

async function act(action, options, more) {
  const host = standIn(options);
  const code = await run(['package'], env(action, more), host.steps);
  assert.ok(!host.lines.join('\n').includes('invalid'), `a planted name is in the log: ${host.lines.join(' | ')}`);
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK']) assert.equal(host.signals.listenerCount(signal), 0);
  return { ...host, code };
}

const before = ['installed', 'files', `has ${marker}`, 'list app', 'judge'];
const untilCopied = [...before, 'put', 'down', 'sync', `has ${marker}`];
const all = [...untilCopied, 'remove', 'health'];

const after = (host) => ({ page: host.site.page, app: host.site.app });
const unchanged = { page: 'down', app: 'old' };

function refused(host, { calls, site, closing, failed }) {
  assert.equal(host.code, 1);
  assert.deepEqual(host.calls, calls);
  assert.deepEqual(after(host), site);
  assert.equal(host.lines.at(-1), closing);
  assert.ok(
    host.lines.some((line) => line.startsWith(`${failed}: failed. `)),
    host.lines.join(' | '),
  );
}

test('a deploy runs every step in order and ends with the new version online', async () => {
  const host = await act('deploy');
  assert.equal(host.code, 0);
  assert.deepEqual(host.calls, all);
  assert.deepEqual(after(host), { page: 'down', app: 'new' });
  assert.deepEqual(host.lines, [
    'Database script: ticked.',
    'Web Deploy: found.',
    'Website address: set.',
    'Package: 12 app files.',
    'Marker in keep: there.',
    'Dry listing: 3 to add, 2 to change, 1 to remove.',
    'Offline page: up.',
    'Stop of the app: seen.',
    'Copy: 3 added, 2 changed, 1 removed.',
    'Marker in keep after the copy: there.',
    'Offline page: down.',
    'Health check: healthy.',
    'The deploy is done.',
  ]);
});

test('a first deploy, with no marker yet, does not look for it again', async () => {
  const host = await act('deploy', { marker: false });
  assert.equal(host.code, 0);
  assert.deepEqual(
    host.calls,
    all.filter((name, at) => at !== untilCopied.length - 1),
  );
  assert.ok(host.lines.includes('Marker in keep: not there.'));
});

test('without the tick nothing is asked of the host', async () => {
  for (const value of [undefined, '', 'false', 'yes', 'True']) {
    const host = await act('deploy', {}, { DEPLOY_DATABASE_SCRIPT: value });
    refused(host, { calls: [], site: unchanged, closing: notChanged, failed: 'Database script' });
  }
});

test('without Web Deploy the run stops before anything', async () => {
  const host = await act('deploy', { installed: false });
  refused(host, { calls: ['installed'], site: unchanged, closing: notChanged, failed: 'Web Deploy' });
});

test('a website address that is missing or not https stops the run before the host is touched', async () => {
  for (const value of [undefined, '', `http://${planted}`, planted]) {
    const host = await act('deploy', {}, { SITE_ADDRESS: value });
    refused(host, { calls: ['installed'], site: unchanged, closing: notChanged, failed: 'Website address' });
  }
});

test('a package folder without app files stops the run before the host is touched', async () => {
  const host = await act('deploy', { files: 0 });
  refused(host, { calls: ['installed', 'files'], site: unchanged, closing: notChanged, failed: 'Package' });
});

test('a deploy without the folder of the package stops the run', async () => {
  const host = standIn();
  assert.equal(await run([], env('deploy'), host.steps), 1);
  assert.deepEqual(host.calls, ['installed']);
  assert.equal(host.lines.at(-1), notChanged);
});

test('a failed look for the marker leaves the site as it was', async () => {
  const host = await act('deploy', { fails: { [`has ${marker}`]: 1 } });
  refused(host, { calls: before.slice(0, 3), site: unchanged, closing: notChanged, failed: 'Marker in keep' });
});

test('a failed dry listing leaves the site as it was', async () => {
  const host = await act('deploy', { fails: { 'list app': 1 } });
  refused(host, { calls: before.slice(0, 4), site: unchanged, closing: notChanged, failed: 'Dry listing' });
});

test('a refused dry listing leaves the site as it was', async () => {
  const host = await act('deploy', { fails: { judge: 1 } });
  refused(host, { calls: before, site: unchanged, closing: notChanged, failed: 'Dry listing' });
});

test('an offline page that cannot be put up leaves the site as it was', async () => {
  const host = await act('deploy', { fails: { put: 3 } });
  const calls = [...before, 'put', 'put', 'put', `has ${offlinePage}`];
  refused(host, { calls, site: unchanged, closing: notChanged, failed: 'Offline page' });
  assert.deepEqual(host.pauses, [5_000, 5_000]);
});

test('a page that arrived although the call failed is named as offline', async () => {
  const host = await act('deploy', { fails: { put: 3 }, pageArrives: true });
  const calls = [...before, 'put', 'put', 'put', `has ${offlinePage}`];
  refused(host, { calls, site: { page: 'up', app: 'old' }, closing: offlineNow, failed: 'Offline page' });
});

test('when nobody can tell whether the page arrived, the log says that', async () => {
  const host = await act('deploy', { fails: { put: 3, [`has ${offlinePage}`]: 1 }, pageArrives: true });
  const closing = 'The app was not changed, but the offline page may be up. Look at the website.';
  const calls = [...before, 'put', 'put', 'put', `has ${offlinePage}`];
  refused(host, { calls, site: { page: 'up', app: 'old' }, closing, failed: 'Offline page' });
});

test('an app that does not stop keeps the offline page and gets no file', async () => {
  for (const down of ['healthy', 'not healthy', 'no answer', 'certificate not accepted']) {
    const host = await act('deploy', { down });
    const site = { page: 'up', app: 'old' };
    refused(host, { calls: [...before, 'put', 'down'], site, closing: offlineNow, failed: 'Stop of the app' });
    assert.ok(host.lines.includes(`Stop of the app: failed. The answer was: ${down}. No app file was copied.`));
  }
});

test('a copy that fails at every try keeps the offline page', async () => {
  const host = await act('deploy', { fails: { sync: 3 } });
  const calls = [...before, 'put', 'down', 'sync', 'sync', 'sync'];
  refused(host, { calls, site: { page: 'up', app: 'half' }, closing: offlineNow, failed: 'Copy' });
  assert.deepEqual(host.pauses, [5_000, 5_000]);
  assert.ok(host.lines.includes('Copy: failed. Web Deploy failed (ERROR_FILE_IN_USE).'));
});

test('a file that the host holds for a moment does not stop the deploy', async () => {
  const host = await act('deploy', { fails: { sync: 2 } });
  assert.equal(host.code, 0);
  assert.deepEqual(host.calls, [...before, 'put', 'down', 'sync', 'sync', 'sync', `has ${marker}`, 'remove', 'health']);
  assert.equal(host.lines.filter((line) => line === 'Copy: trying again.').length, 2);
});

test('a marker that is gone after the copy keeps the offline page', async () => {
  const host = await act('deploy', { removesMarker: true });
  const site = { page: 'up', app: 'new' };
  refused(host, { calls: untilCopied, site, closing: offlineNow, failed: 'Marker in keep after the copy' });
});

test('a marker that cannot be looked for after the copy keeps the offline page', async () => {
  // The first look works, and every try of the second one fails.
  let looks = 0;
  const host = standIn();
  const real = host.steps.has;
  host.steps.has = async (target, name) => {
    looks += 1;
    if (looks === 1) return real(target, name);
    host.calls.push(`has ${name}`);
    throw hostError();
  };
  host.code = await run(['package'], env('deploy'), host.steps);
  const calls = [...untilCopied, `has ${marker}`, `has ${marker}`];
  const site = { page: 'up', app: 'new' };
  refused(host, { calls, site, closing: offlineNow, failed: 'Marker in keep after the copy' });
});

test('an offline page that cannot be taken down is put up again', async () => {
  const host = await act('deploy', { fails: { remove: 3 } });
  const calls = [...untilCopied, 'remove', 'remove', 'remove', 'put'];
  refused(host, { calls, site: { page: 'up', app: 'new' }, closing: offlineNow, failed: 'Offline page' });
  assert.ok(host.lines.includes('Offline page: up again.'));
});

test('a health check that fails puts the offline page up again', async () => {
  for (const health of ['not healthy', 'no answer', 'certificate not accepted']) {
    const host = await act('deploy', { health });
    const site = { page: 'up', app: 'new' };
    refused(host, { calls: [...all, 'put'], site, closing: offlineNow, failed: 'Health check' });
    assert.ok(host.lines.includes(`Health check: failed. The answer was: ${health}.`));
  }
});

test('a health check that breaks puts the offline page up again, and keeps the address off the log', async () => {
  const host = await act('deploy', { fails: { health: 1 }, error: systemError });
  const site = { page: 'up', app: 'new' };
  refused(host, { calls: [...all, 'put'], site, closing: offlineNow, failed: 'Health check' });
  assert.ok(host.lines.includes('Health check: failed. An unexpected error (ECONNRESET).'));
});

test('when the offline page cannot go up again, the log says it in plain words', async () => {
  const host = standIn({ health: 'not healthy' });
  const real = host.steps.put;
  let puts = 0;
  host.steps.put = async () => {
    puts += 1;
    if (puts === 1) return real();
    host.calls.push('put');
    throw hostError();
  };
  host.code = await run(['package'], env('deploy'), host.steps);
  const calls = [...all, 'put', 'put', 'put'];
  refused(host, { calls, site: { page: 'down', app: 'new' }, closing: notUpAgain, failed: 'Offline page' });
});

for (const signal of ['SIGINT', 'SIGBREAK']) {
  test(`a ${signal} during the health check puts the offline page up again`, async () => {
    const host = await act('deploy', { during: { health: (signals) => signals.emit(signal) } });
    const site = { page: 'up', app: 'new' };
    refused(host, { calls: [...all, 'put'], site, closing: offlineNow, failed: 'Health check' });
    assert.ok(host.lines.includes('Health check: failed. A signal stopped the run.'));
  });
}

test('a signal during the wait for the stop copies nothing', async () => {
  const host = await act('deploy', { during: { down: (signals) => signals.emit('SIGTERM') } });
  const site = { page: 'up', app: 'old' };
  refused(host, { calls: [...before, 'put', 'down'], site, closing: offlineNow, failed: 'Stop of the app' });
});

test('a copy that a signal stopped is not tried again', async () => {
  const stopped = { fails: { sync: 1 }, during: { sync: (signals) => signals.emit('SIGTERM') } };
  const host = await act('deploy', stopped);
  const site = { page: 'up', app: 'half' };
  refused(host, { calls: [...before, 'put', 'down', 'sync'], site, closing: offlineNow, failed: 'Copy' });
});

test('a signal before the offline page leaves the site as it was', async () => {
  const host = await act('deploy', { during: { judge: (signals) => signals.emit('SIGHUP') } });
  refused(host, { calls: before, site: unchanged, closing: notChanged, failed: 'Offline page' });
});

test('after a signal the offline page is still tried as often as before', async () => {
  const stopped = { fails: { put: 0 }, health: 'healthy', during: { health: (signals) => signals.emit('SIGINT') } };
  const host = standIn(stopped);
  const real = host.steps.put;
  let puts = 0;
  host.steps.put = async () => {
    puts += 1;
    if (puts !== 2) return real();
    host.calls.push('put');
    throw hostError();
  };
  host.code = await run(['package'], env('deploy'), host.steps);
  assert.deepEqual(host.calls, [...all, 'put', 'put']);
  assert.deepEqual(after(host), { page: 'up', app: 'new' });
  assert.equal(host.lines.at(-1), offlineNow);
});

test('offline puts the page up, with no tick, no address and no package', async () => {
  const host = standIn();
  assert.equal(await run([], { ...login, DEPLOY_ACTION: 'offline' }, host.steps), 0);
  assert.deepEqual(host.calls, ['put']);
  assert.equal(host.site.page, 'up');
  assert.deepEqual(host.lines, ['Offline page: up.']);
});

test('online takes the page down, with no tick, no address and no package', async () => {
  const host = standIn({ page: 'up' });
  assert.equal(await run([], { ...login, DEPLOY_ACTION: 'online' }, host.steps), 0);
  assert.deepEqual(host.calls, ['remove']);
  assert.equal(host.site.page, 'down');
  assert.deepEqual(host.lines, ['Offline page: down.']);
});

test('offline that fails says that the page may not be up', async () => {
  const host = await act('offline', { fails: { put: 3 } });
  const closing = 'The offline page may not be up. Look at the website.';
  refused(host, { calls: ['put', 'put', 'put'], site: unchanged, closing, failed: 'Offline page' });
});

test('online that fails says that the page may still be up', async () => {
  const host = await act('online', { page: 'up', fails: { remove: 3 } });
  const closing = 'The offline page may still be up. Look at the website.';
  const site = { page: 'up', app: 'old' };
  refused(host, { calls: ['remove', 'remove', 'remove'], site, closing, failed: 'Offline page' });
});

test('dry-run is one listing of the offline page and nothing else', async () => {
  const host = standIn();
  assert.equal(await run([], { ...login, DEPLOY_ACTION: 'dry-run' }, host.steps), 0);
  assert.deepEqual(host.calls, [`list ${offlinePage}`]);
  assert.deepEqual(after(host), unchanged);
  assert.deepEqual(host.lines, ['Dry run: the login, the port and the certificate are fine. Nothing was written.']);
});

test('a dry run that fails changed nothing', async () => {
  const host = await act('dry-run', { fails: { [`list ${offlinePage}`]: 1 } });
  refused(host, { calls: [`list ${offlinePage}`], site: unchanged, closing: notChanged, failed: 'Dry run' });
});

test('an unknown action does nothing and ends with 2', async () => {
  for (const action of [undefined, '', 'destroy', 'constructor', 'DEPLOY']) {
    const host = standIn();
    assert.equal(await run(['package'], env(action), host.steps), 2, String(action));
    assert.deepEqual(host.calls, []);
    assert.deepEqual(host.lines, ['deploy: DEPLOY_ACTION must be dry-run, deploy, offline or online.']);
  }
});

test('the steps of a real run are those of web-deploy and of the health wait', () => {
  assert.equal(machine.waitForDown, waitForDown);
  assert.equal(machine.waitForHealth, waitForHealth);
  assert.equal(machine.judge, judgeListing);
  assert.equal(machine.signals, process);
  for (const name of ['installed', 'put', 'remove', 'list', 'sync', 'has']) {
    assert.equal(typeof machine[name], 'function', name);
  }
});

// A stand-in for the program behind the real `web-deploy.mjs`.
function program(answer = () => ({ code: 0, output: '' })) {
  const calls = [];
  const lines = [];
  const signals = new EventEmitter();
  const web = webDeploy({
    program: 'C:\\fake tools\\msdeploy.exe',
    exists: () => true,
    signals,
    start: (command, args) => {
      const child = new EventEmitter();
      child.stdout = new PassThrough();
      child.stderr = new PassThrough();
      child.kill = () => true;
      calls.push(args);
      const { code, output } = answer(args);
      setImmediate(() => {
        child.stdout.write(output);
        setImmediate(() => {
          child.stdout.end();
          child.stderr.end();
          child.emit('close', code);
        });
      });
      return child;
    },
  });
  const steps = {
    ...web,
    waitForDown: async () => 'down',
    waitForHealth: async () => 'healthy',
    sleep: async () => {},
    say: (line) => lines.push(line),
    signals,
  };
  return { calls, lines, steps };
}

function packageFolder(t) {
  const folder = mkdtempSync(join(tmpdir(), 'olmcp-deploy-test-'));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  for (const file of ['app/web.config', 'app/wwwroot/index.html', 'database/migrations.sql']) {
    mkdirSync(join(folder, file, '..'), { recursive: true });
    writeFileSync(join(folder, file), 'x');
  }
  return folder;
}

const listing = 'Total changes: 2 (2 added, 0 deleted, 0 updated, 0 parameters changed, 0 bytes copied)';
const sourceOf = (args) => args.find((arg) => arg.startsWith('-source:'));

test('a deploy sends the folder app and never the folder database', async (t) => {
  const folder = packageFolder(t);
  const host = program(() => ({ code: 0, output: listing }));
  assert.equal(await run([folder], env('deploy'), host.steps), 0, host.lines.join(' | '));
  assert.ok(host.lines.includes('Package: 2 app files.'));

  assert.deepEqual(
    host.calls.map((args) => [args[0], args.includes('-whatif')]),
    [
      ['-verb:dump', false],
      ['-verb:sync', true],
      ['-verb:sync', false],
      ['-verb:sync', false],
      ['-verb:dump', false],
      ['-verb:delete', false],
    ],
  );
  const app = `-source:contentPath="${resolve(folder, 'app')}"`;
  const page = `-source:contentPath="${fileURLToPath(new URL(`./${offlinePage}`, import.meta.url))}"`;
  assert.deepEqual([sourceOf(host.calls[1]), sourceOf(host.calls[3])], [app, app]);
  assert.equal(sourceOf(host.calls[2]), page);
  assert.ok(existsSync(new URL(`./${offlinePage}`, import.meta.url)));
  assert.ok(host.calls.flat().every((arg) => !/database|migrations|allowUntrusted/i.test(arg)));
});

test('dry-run writes nothing: its one call to the program is a what-if of the offline page', async () => {
  const host = program();
  assert.equal(await run([], env('dry-run'), host.steps), 0);
  assert.equal(host.calls.length, 1);
  assert.ok(host.calls[0].includes('-whatif'));
  assert.ok(sourceOf(host.calls[0]).endsWith(`${offlinePage}"`));
});

test('online when the page is down already is a success', async () => {
  const host = program(() => ({ code: 4294967295, output: 'Error Code: FileOrFolderNotFound' }));
  assert.equal(await run([], env('online'), host.steps), 0);
  assert.deepEqual(host.lines, ['Offline page: down.']);
});

test('a login value that is missing is named, and nothing is started', async () => {
  const host = program();
  assert.equal(await run([], { ...env('offline'), HOST_PASSWORD: undefined }, host.steps), 1);
  assert.equal(host.calls.length, 0);
  assert.ok(host.lines.includes('Offline page: failed. HOST_PASSWORD is not set.'));
});

// The script as GitHub starts it, with the guard. Only runs that stop before Web Deploy are used.
function script(more) {
  const file = fileURLToPath(new URL('./deploy.mjs', import.meta.url));
  // Windows takes any casing of a name, and no login of the machine may reach the script.
  const ours = /^(deploy_.*|host_.*|site_address)$/i;
  const clean = Object.fromEntries(Object.entries(process.env).filter(([name]) => !ours.test(name)));
  return spawnSync(process.execPath, ['--import', guard, file], {
    env: { ...clean, ...more },
    encoding: 'utf8',
    timeout: 30_000,
  });
}

test('the script ends with 2 without an action, and with 1 when it has to stop', () => {
  const none = script({});
  assert.equal(none.status, 2, none.stderr);
  const unticked = script({ DEPLOY_ACTION: 'deploy' });
  assert.equal(unticked.status, 1, unticked.stderr);
  assert.ok(unticked.stdout.includes(notChanged), unticked.stdout);
  const noLogin = script({ DEPLOY_ACTION: 'dry-run' });
  assert.equal(noLogin.status, 1, noLogin.stderr);
  assert.ok(noLogin.stdout.includes('HOST_SERVER is not set.'), noLogin.stdout);
});

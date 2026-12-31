// No test uses the network: the clock and the registry are passed in.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { checkAges, parseExceptions, readRegistry, registryDates, rulingForm, run } from './package-age.mjs';

const script = fileURLToPath(new URL('./package-age.mjs', import.meta.url));
const exceptionFile = fileURLToPath(new URL('./package-exceptions.json', import.meta.url));

const day = 24 * 60 * 60 * 1000;
const now = Date.parse('2030-03-01T12:00:00Z');
const agoIso = (ms) => new Date(now - ms).toISOString();
const old = agoIso(100 * day);

const nuget = (name, version = '1.0.0') => ({ system: 'nuget', name, version });
const npm = (name, version = '1.0.0') => ({ system: 'npm', name, version });
const exception = (changes = {}) => ({
  system: 'nuget',
  name: 'Sample.Young',
  version: '1.0.0',
  kind: 'age',
  reason: 'A made-up reason.',
  ruling: 'D-99',
  ...changes,
});

const check = (packages, published, exceptions = []) =>
  checkAges({ packages, exceptions, now, fetchDate: async (pkg) => published[pkg.name] });
const names = (list) => list.map(({ name }) => name);

test('a version published exactly 15 days ago passes', async () => {
  const result = await check([nuget('Sample.Old')], { 'Sample.Old': agoIso(15 * day) });

  assert.deepEqual(result.failures, []);
});

test('a version one second younger than 15 days fails', async () => {
  const result = await check([nuget('Sample.Young')], { 'Sample.Young': agoIso(15 * day - 1000) });

  assert.deepEqual(names(result.failures), ['Sample.Young']);
  assert.match(result.failures[0].why, /published 2030-02-14T12:00:01Z, 14 days 23 hours old/);
  assert.match(result.failures[0].why, /15 days are up at 2030-03-01T12:00:01Z/);
});

test('a version with no publish date or the hidden date fails, even with an exception', async () => {
  for (const published of [undefined, '', 'soon', '1900-01-01T00:00:00+00:00']) {
    const result = await check([nuget('Sample.Young')], { 'Sample.Young': published }, [exception()]);

    assert.deepEqual(names(result.failures), ['Sample.Young'], String(published));
    assert.match(result.failures[0].why, /no publish date/);
  }
});

test('a young version with an exact age exception passes and is listed as an exception', async () => {
  const result = await check([nuget('sample.young')], { 'sample.young': agoIso(day) }, [exception()]);

  assert.deepEqual(result.failures, []);
  assert.deepEqual(names(result.excepted), ['sample.young']);
  assert.equal(result.excepted[0].ruling, 'D-99');
});

test('an exception does not cover another version, system or kind', async () => {
  const young = { 'Sample.Young': agoIso(day) };

  for (const [pkg, entry] of [
    [nuget('Sample.Young', '1.0.1'), exception()],
    [npm('Sample.Young'), exception()],
    [nuget('Sample.Young'), exception({ kind: 'license' })],
  ]) {
    const result = await check([pkg], young, [entry]);

    assert.deepEqual(names(result.failures), ['Sample.Young'], JSON.stringify(entry));
  }
});

test('npm names must match exactly as written', async () => {
  const result = await check([npm('Sample')], { Sample: agoIso(day) }, [exception({ system: 'npm', name: 'sample' })]);

  assert.deepEqual(names(result.failures), ['Sample']);
});

test('failures are sorted by system, name and version', async () => {
  const young = agoIso(day);
  const result = await check(
    [nuget('b'), nuget('A', '10.0.0'), npm('z'), nuget('a', '9.0.0'), { ...npm('tool'), system: 'dotnet-tool' }],
    { a: young, A: young, b: young, z: young, tool: young },
  );

  assert.deepEqual(
    result.failures.map(({ system, name, version }) => `${system} ${name} ${version}`),
    ['dotnet-tool tool 1.0.0', 'npm z 1.0.0', 'nuget a 9.0.0', 'nuget A 10.0.0', 'nuget b 1.0.0'],
  );
});

const badEntries = {
  'no ruling': exception({ ruling: undefined }),
  'an empty ruling': exception({ ruling: '' }),
  'a ruling that is not a ruling number': exception({ ruling: 'owner said yes' }),
  'no version': exception({ version: undefined }),
  'a caret range': exception({ version: '^1.0.0' }),
  'a bracket range': exception({ version: '[1.0.0, )' }),
  'a wildcard': exception({ version: '1.*' }),
  'an x range': exception({ version: '1.0.x' }),
  'a name with a wildcard': exception({ name: 'Sample.*' }),
  'no reason': exception({ reason: ' ' }),
  'an unknown system': exception({ system: 'pip' }),
  'an unknown kind': exception({ kind: 'any' }),
};

test('an exception without a ruling, or for more than one exact version, is refused', () => {
  assert.deepEqual(parseExceptions(JSON.stringify([exception()])), [exception()]);
  for (const [what, entry] of Object.entries(badEntries)) {
    assert.throws(() => parseExceptions(JSON.stringify([entry])), /entry 1/, what);
  }
  assert.throws(() => parseExceptions('{}'), /must be a list/);
});

test('a ruling has two or three digits', () => {
  for (const ruling of ['D-05', 'D-38', 'D-133']) {
    assert.match(ruling, rulingForm);
    assert.doesNotThrow(() => parseExceptions(JSON.stringify([exception({ ruling })])), ruling);
  }
  for (const ruling of ['D-5', 'D-1333', 'd-133', 'D-13a', '']) {
    assert.doesNotMatch(ruling, rulingForm);
    assert.throws(() => parseExceptions(JSON.stringify([exception({ ruling })])), /entry 1/, ruling);
  }
  assert.throws(() => parseExceptions(JSON.stringify([exception({ ruling: 'D-5' })])), /must look like D-12 or D-133/);
});

test('the real exception file is complete and names only approved exceptions', async () => {
  const entries = parseExceptions(await readFile(exceptionFile, 'utf8'));

  for (const entry of entries) {
    assert.deepEqual(Object.keys(entry).sort(), ['kind', 'name', 'reason', 'ruling', 'system', 'version']);
    assert.match(entry.ruling, rulingForm);
  }
  assert.deepEqual(
    entries.map((e) => `${e.system} ${e.name} ${e.version} ${e.kind} ${e.ruling}`).sort(),
    [
      'dotnet-tool nuget-license 4.0.20 age D-56',
      'msbuild-sdk Microsoft.VisualStudio.JavaScript.Sdk 1.0.6165494 license D-60',
      'npm @axe-core/playwright 4.14.1 license D-05',
      'npm @fontsource-variable/red-hat-display 5.3.1 license D-05',
      'npm @fontsource-variable/red-hat-text 5.3.1 license D-05',
      'npm axe-core 4.14.1 license D-05',
      'npm lightningcss 1.33.0 license D-05',
      'npm lightningcss-android-arm64 1.33.0 license D-05',
      'npm lightningcss-darwin-arm64 1.33.0 license D-05',
      'npm lightningcss-darwin-x64 1.33.0 license D-05',
      'npm lightningcss-freebsd-x64 1.33.0 license D-05',
      'npm lightningcss-linux-arm-gnueabihf 1.33.0 license D-05',
      'npm lightningcss-linux-arm64-gnu 1.33.0 license D-05',
      'npm lightningcss-linux-arm64-musl 1.33.0 license D-05',
      'npm lightningcss-linux-x64-gnu 1.33.0 license D-05',
      'npm lightningcss-linux-x64-musl 1.33.0 license D-05',
      'npm lightningcss-win32-arm64-msvc 1.33.0 license D-05',
      'npm lightningcss-win32-x64-msvc 1.33.0 license D-05',
      'npm ws 8.23.4 age D-395',
      'nuget MailKit 5.2.1 age D-431',
      'nuget Microsoft.Data.SqlClient.SNI.runtime 6.0.3 license D-38',
      'nuget Microsoft.Identity.Client.NativeInterop 0.20.6 license D-38',
      'nuget MimeKit.Core 5.2.1 age D-431',
    ],
  );
});

const answer = (body, status = 200) => ({ ok: status === 200, status, json: async () => body });

test('a failed request is tried three times, then the registry is named', async () => {
  const waits = [];
  let calls = 0;
  const fetchDate = registryDates({
    fetch: async () => {
      calls += 1;
      return answer({}, 503);
    },
    wait: async (ms) => waits.push(ms),
  });

  await assert.rejects(fetchDate(nuget('Sample.Old')), /nuget\.org registry did not answer .*HTTP 503/);
  assert.equal(calls, 3);
  assert.equal(waits.length, 2);
});

test('a request that works on the third try gives the date', async () => {
  let calls = 0;
  const fetchDate = registryDates({
    fetch: async () => {
      calls += 1;
      if (calls === 1) throw new TypeError('fetch failed');
      return calls === 2 ? answer({}, 500) : answer({ published: old });
    },
    wait: async () => {},
  });

  assert.equal(await fetchDate(nuget('Sample.Old')), old);
});

test('requests carry only the package name and version and a generic client name', async () => {
  const requests = [];
  const fetchDate = registryDates({
    fetch: async (url, options) => {
      requests.push({ url, headers: options.headers });
      return url.includes('npmjs') ? answer({ time: { '2.0.0': old } }) : answer({ published: old });
    },
  });

  assert.equal(await fetchDate(npm('@types/sample', '2.0.0')), old);
  assert.equal(await fetchDate(npm('@types/sample', '2.0.1')), undefined);
  assert.equal(await fetchDate(nuget('Sample.Old', '1.0.0-RC.1')), old);
  assert.deepEqual(
    requests.map(({ url }) => url),
    [
      'https://registry.npmjs.org/@types%2Fsample',
      'https://api.nuget.org/v3/registration5-gz-semver2/sample.old/1.0.0-rc.1.json',
    ],
  );
  for (const { headers } of requests) {
    assert.deepEqual(headers, { 'user-agent': 'package-age-check', accept: 'application/json' });
  }
});

const shared = (fetch, wait) => ({ fetch, wait, registry: 'sample list', what: 'the index' });
const sharedAddress = 'https://api.example.test/index.json';

test('the shared read tries three times, waits between the tries and then gives an error', async () => {
  const steps = [];
  const options = shared(
    async () => {
      steps.push('try');
      return answer({}, 503);
    },
    async (ms) => steps.push(ms),
  );

  await assert.rejects(readRegistry(sharedAddress, options), /the sample list did not answer for the index \(HTTP 503\)/);
  assert.deepEqual(steps, ['try', 1000, 'try', 2000, 'try']);
});

test('the shared read gives the body, or nothing for an address that is not known', async () => {
  const requests = [];
  const read = (status) =>
    readRegistry(
      sharedAddress,
      shared(async (url, { headers }) => {
        requests.push({ url, headers });
        return answer({ a: 1 }, status);
      }),
    );

  assert.deepEqual(await read(200), { a: 1 });
  assert.equal(await read(404), undefined);
  assert.deepEqual(requests, Array(2).fill({
    url: sharedAddress,
    headers: { 'user-agent': 'package-age-check', accept: 'application/json' },
  }));
});

test('a version the registry does not know has no date', async () => {
  const fetchDate = registryDates({ fetch: async () => answer({}, 404) });

  assert.equal(await fetchDate(nuget('Sample.Gone')), undefined);
  assert.equal(await fetchDate(npm('sample-gone')), undefined);
});

test('no more than eight packages are asked about at once', async () => {
  let open = 0;
  let most = 0;
  const packages = Array.from({ length: 30 }, (_, index) => nuget(`Sample.${index}`));

  await checkAges({
    packages,
    exceptions: [],
    now,
    fetchDate: async () => {
      most = Math.max(most, (open += 1));
      await new Promise((resolve) => setImmediate(resolve));
      open -= 1;
      return old;
    },
  });

  assert.equal(most, 8);
});

const serverLock = (dependencies) => JSON.stringify({ version: 2, dependencies });
const defaultServer = serverLock({
  'net10.0': {
    'Sample.Server': { type: 'Direct', resolved: '1.0.0' },
    'our.project': { type: 'Project' },
  },
  'net10.0/win-x64': { 'Sample.Server': { type: 'Direct', resolved: '1.0.0' } },
});
const defaultTests = serverLock({ 'net10.0': { 'Sample.Tests': { type: 'Direct', resolved: '1.0.0' } } });
const tarball = (name, version) =>
  `https://registry.npmjs.org/${name}/-/${name.split('/').at(-1)}-${version}.tgz`;
const clientLock = (packages) =>
  JSON.stringify({ lockfileVersion: 3, packages: { '': { name: 'client', version: '0.0.0' }, ...packages } });
const client = 'olmcp.client/package-lock.json';
const tools = '.config/dotnet-tools.json';
const exceptionsName = 'tools/gates/package-exceptions.json';

async function project(t, files = {}, { tracked = [] } = {}) {
  const root = await mkdtemp(join(tmpdir(), 'olmcp-age-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const all = {
    'OLMCP.Server/packages.lock.json': defaultServer,
    'OLMCP.Server.Tests/packages.lock.json': defaultTests,
    [exceptionsName]: '[]',
    ...files,
  };
  for (const [name, content] of Object.entries(all)) {
    if (content === null) continue;
    await mkdir(dirname(join(root, name)), { recursive: true });
    await writeFile(join(root, name), content);
  }
  const git = (...args) => {
    const result = spawnSync('git', ['-C', root, '-c', 'core.autocrlf=false', ...args], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 60_000,
    });
    assert.equal(result.status, 0, result.stderr);
  };
  git('init', '--quiet');
  for (const name of tracked) git('add', '--force', '--', name);
  return root;
}

async function gate(root, published = {}) {
  const asked = [];
  const output = [];
  const status = await run({
    root,
    now,
    fetch: async (url) => {
      asked.push(url);
      const young = Object.entries(published).find(([part]) => url.includes(part));
      const date = young ? young[1] : old;
      if (date === 'down') return answer({}, 500);
      return url.includes('npmjs')
        ? answer({ time: Object.fromEntries(['1.0.0', '2.0.0'].map((v) => [v, date])) })
        : answer({ published: date });
    },
    wait: async () => {},
    log: (text) => output.push(text),
    report: (text) => output.push(text),
  });
  return { status, output: output.join('\n'), asked };
}

test('the server lock files are read, our own projects are skipped and counts are printed', async (t) => {
  const result = await gate(await project(t));

  assert.equal(result.status, 0, result.output);
  assert.match(result.output, /OLMCP\.Server\/packages\.lock\.json: 1 package/);
  assert.match(result.output, /OLMCP\.Server\.Tests\/packages\.lock\.json: 1 package/);
  assert.match(result.output, /olmcp\.client\/package-lock\.json: not on disk, not checked/);
  assert.match(result.output, /checked 2 packages: 0 failed, 0 excepted/);
  assert.equal(result.asked.length, 2);
});

test('a young package exits 1 and is named', async (t) => {
  const result = await gate(await project(t), { 'sample.server': agoIso(day) });

  assert.equal(result.status, 1, result.output);
  assert.match(result.output, /nuget Sample\.Server 1\.0\.0: published .* 1 days 0 hours old/);
});

test('a registry that does not answer exits 2', async (t) => {
  const result = await gate(await project(t), { 'sample.server': 'down' });

  assert.equal(result.status, 2, result.output);
  assert.match(result.output, /could not run: the nuget\.org registry did not answer/);
});

test('a bad exception file exits 2 before any request', async (t) => {
  const root = await project(t, { [exceptionsName]: JSON.stringify([exception({ version: '*' })]) });

  const result = await gate(root);

  assert.equal(result.status, 2, result.output);
  assert.match(result.output, /entry 1/);
  assert.deepEqual(result.asked, []);
});

test('the client lock file and the tool list are checked although git does not track them', async (t) => {
  const root = await project(t, {
    [client]: clientLock({
      'node_modules/sample-client': { version: '1.0.0', resolved: tarball('sample-client', '1.0.0') },
      'node_modules/sample-client/node_modules/@sample/inner': { version: '2.0.0' },
    }),
    [tools]: JSON.stringify({ version: 1, tools: { 'sample-tool': { version: '1.0.0' } } }),
  });

  const result = await gate(root, { 'sample%2Finner': agoIso(day), 'sample-tool': agoIso(day) });

  assert.equal(result.status, 1, result.output);
  assert.match(result.output, /olmcp\.client\/package-lock\.json: 2 packages/);
  assert.match(result.output, /\.config\/dotnet-tools\.json: 1 package/);
  assert.match(result.output, /dotnet-tool sample-tool 1\.0\.0: published/);
  assert.match(result.output, /npm @sample\/inner 2\.0\.0: published/);
});

test('our own client folders are skipped and another name in the lock file is followed', async (t) => {
  const root = await project(t, {
    [client]: clientLock({
      'packages/own': { version: '0.0.0' },
      'node_modules/own': { resolved: 'packages/own', link: true },
      'node_modules/alias': { name: 'sample-real', version: '1.0.0', resolved: tarball('sample-real', '1.0.0') },
    }),
  });

  const result = await gate(root);

  assert.equal(result.status, 0, result.output);
  assert.match(result.output, /package-lock\.json: 1 package\b/);
  const askedNpm = result.asked.filter((url) => new URL(url).host === 'registry.npmjs.org');
  assert.deepEqual(askedNpm, ['https://registry.npmjs.org/sample-real']);
});

test('a client package that npm would get from somewhere else fails', async (t) => {
  for (const entry of [
    { version: '1.0.0', resolved: tarball('other', '1.0.0') },
    { version: '1.0.0', resolved: tarball('sample', '2.0.0') },
    { version: '1.0.0', resolved: 'git+https://git.example.test/sample.git' },
    { resolved: '../outside', link: true },
  ]) {
    const root = await project(t, {
      [client]: clientLock({
        'node_modules/sample': entry,
        'node_modules/deep/node_modules/sample': { version: '1.0.0', resolved: tarball('sample', '1.0.0') },
      }),
    });

    const result = await gate(root);

    assert.equal(result.status, 1, `${JSON.stringify(entry)} ${result.output}`);
    assert.match(result.output, /npm sample .*not from the npm registry/);
  }
});

test('a tracked file that is missing exits 2', async (t) => {
  for (const name of [client, tools]) {
    const root = await project(t, { [name]: '{}' }, { tracked: [name] });
    await rm(join(root, name));

    const result = await gate(root);

    assert.equal(result.status, 2, result.output);
    assert.ok(result.output.includes(`${name} is missing`), result.output);
  }
});

test('a missing server lock file, an empty one or one that cannot be read exits 2', async (t) => {
  for (const [content, message] of [
    [null, /packages\.lock\.json is missing/],
    [serverLock({ 'net10.0': { 'our.project': { type: 'Project' } } }), /has no packages/],
    [serverLock({}), /has no packages/],
    ['not json', /is not JSON/],
    [serverLock({ 'net10.0': { 'Sample.Server': { type: 'Direct' } } }), /no version/],
  ]) {
    const result = await gate(await project(t, { 'OLMCP.Server/packages.lock.json': content }));

    assert.equal(result.status, 2, `${content} ${result.output}`);
    assert.match(result.output, message);
  }
});

test('a client lock file with no packages or of another kind exits 2', async (t) => {
  for (const [content, message] of [
    [clientLock({}), /has no packages/],
    [JSON.stringify({ lockfileVersion: 1, dependencies: {} }), /version 3/],
  ]) {
    const result = await gate(await project(t, { [client]: content }));

    assert.equal(result.status, 2, result.output);
    assert.match(result.output, message);
  }
});

test('the command runs the check on the project it sits in', async (t) => {
  const root = await project(t, { [exceptionsName]: JSON.stringify([exception({ ruling: '' })]) });
  await copyFile(script, join(root, 'tools/gates/package-age.mjs'));

  const result = spawnSync(process.execPath, [join(root, 'tools/gates/package-age.mjs')], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: 60_000,
  });

  assert.equal(result.status, 2, `${result.stdout}${result.stderr}`);
  assert.match(result.stderr, /could not run: .*entry 1: no ruling/);
});

test('a project, lock file or tool list that is not on the list fails', async (t) => {
  for (const name of [
    'Other/Other.csproj',
    'Other/Other.fsproj',
    'Other/packages.lock.json',
    'Other/packages.config',
    'Other/package.json',
    'Other/package-lock.json',
    'olmcp.client/npm-shrinkwrap.json',
    'olmcp.client/yarn.lock',
    'dotnet-tools.json',
  ]) {
    for (const tracked of [[], [name]]) {
      const result = await gate(await project(t, { [name]: '{}' }, { tracked }));

      assert.equal(result.status, 2, `${name} ${result.output}`);
      assert.ok(result.output.includes(`${name} is not on the list`), result.output);
      assert.deepEqual(result.asked, []);
    }
  }
});

test('a project file that git ignores does not count', async (t) => {
  const root = await project(t, { '.gitignore': 'copies/\n', 'copies/Other.csproj': '<Project />' });

  assert.equal((await gate(root)).status, 0);
});

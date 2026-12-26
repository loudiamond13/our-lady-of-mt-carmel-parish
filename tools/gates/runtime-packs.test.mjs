// No test uses the network: the clock and the registry are passed in.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { inRange, packsOf, run } from './runtime-packs.mjs';

const day = 24 * 60 * 60 * 1000;
const now = Date.parse('2030-03-01T12:00:00Z');
const agoIso = (ms) => new Date(now - ms).toISOString();
const old = agoIso(100 * day);

const runtime = 'Microsoft.NETCore.App.Runtime.win-x64';
const web = 'Microsoft.AspNetCore.App.Runtime.win-x64';
const dependency = (name, version = '10.0.16') => ({ name, version: `[${version}, ${version}]` });
const twoPacks = [dependency(web), dependency(runtime)];
const assetsOf = (downloadDependencies, packageFolders = {}) => ({
  project: { frameworks: { 'net10.0': { downloadDependencies } } },
  packageFolders,
});

test('each pack of the restore gives its name and exact version', () => {
  assert.deepEqual(packsOf(assetsOf([dependency(web), dependency(runtime, '10.0.17')])), [
    { system: 'nuget', name: web, version: '10.0.16' },
    { system: 'nuget', name: runtime, version: '10.0.17' },
  ]);
  assert.deepEqual(packsOf(assetsOf([dependency(runtime, '11.0.0-preview.1')])), [
    { system: 'nuget', name: runtime, version: '11.0.0-preview.1' },
  ]);
});

test('a pack that is not named with one exact version is an error', () => {
  for (const version of [
    '[10.0.16, 10.0.17]',
    '[10.0.16, )',
    '(, 10.0.16]',
    '(10.0.16, 10.0.16)',
    '[10.0.*, 10.0.*]',
    '10.0.*',
    '10.0.16',
    '',
    undefined,
  ]) {
    assert.throws(() => packsOf(assetsOf([{ name: runtime, version }])), /one exact version/, String(version));
  }
});

test('a pack name that could leave the package folder is an error', () => {
  for (const name of ['../sample', 'sample/inner', 'sample\\inner', '..', 'sample..inner', '', undefined]) {
    assert.throws(() => packsOf(assetsOf([dependency(name)])), /pack name/, String(name));
  }
});

test('an empty or missing list of packs is an error', () => {
  for (const assets of [
    assetsOf([]),
    assetsOf(undefined),
    assetsOf({}),
    { project: { frameworks: { 'net9.0': { downloadDependencies: twoPacks } } } },
    {},
    null,
  ]) {
    assert.throws(() => packsOf(assets), /names no runtime packs/, JSON.stringify(assets));
  }
});

// A pack of the .NET runtime itself, not of ASP.NET Core and not the app host.
const withoutRuntime = [dependency(web), dependency('Microsoft.NETCore.App.Host.win-x64')];
const runtimeMissing = /the \.NET runtime pack is missing/;

test('a list of packs without the .NET runtime pack is an error', () => {
  assert.throws(() => packsOf(assetsOf(withoutRuntime)), runtimeMissing);
});

test('a restore without the .NET runtime pack exits 2', async (t) => {
  const result = await gate(await project(t, { dependencies: [dependency(web)] }));

  assert.equal(result.status, 2, result.output);
  assert.match(result.output, runtimeMissing);
  assert.deepEqual(result.requests, []);
});

// Each range with the versions just inside and just outside its ends.
const ranges = [
  ['[1.0.0, 2.0.0)', ['1.0.0', '1.9.9'], ['0.9.9', '2.0.0']],
  ['(1.0.0, 2.0.0]', ['1.0.1', '2.0.0'], ['1.0.0', '2.0.1']],
  ['[1.0.0, 2.0.0]', ['1.0.0', '2.0.0'], ['0.9.9', '2.0.1']],
  ['(1.0.0, 2.0.0)', ['1.0.1', '1.9.9'], ['1.0.0', '2.0.0']],
  ['(, 2.0.0)', ['0.0.0', '1.9.9'], ['2.0.0']],
  ['(, 2.0.0]', ['0.0.0', '2.0.0'], ['2.0.1']],
  ['[1.0.0, )', ['1.0.0', '999.0.0'], ['0.9.9']],
  ['(1.0.0, )', ['1.0.1'], ['1.0.0']],
  ['[1.0.0]', ['1.0.0'], ['0.9.9', '1.0.1']],
  ['[1.0.2, 1.0.10]', ['1.0.2', '1.0.9', '1.0.10'], ['1.0.1', '1.0.11']],
  ['(, 6.10.6.2]', ['6.10.6', '6.10.6.2'], ['6.10.6.3', '6.10.7']],
];

test('a version is affected inside a range and not outside it', () => {
  for (const [range, inside, outside] of ranges) {
    for (const version of inside) assert.equal(inRange(version, range), true, `${version} in ${range}`);
    for (const version of outside) assert.equal(inRange(version, range), false, `${version} in ${range}`);
  }
});

test('a preview end of a range sorts below the release with the same numbers', () => {
  for (const [range, inside, outside] of [
    ['[10.0.0-preview.1.25120.3, 10.0.14]', ['10.0.0', '10.0.14'], ['9.9.9', '10.0.15']],
    ['(10.0.0-rc.1, 10.0.14]', ['10.0.0'], ['9.9.9']],
    ['[11.0.0-preview.1, 11.0.0)', [], ['10.0.16', '11.0.0']],
    ['[1.0.0, 2.0.0-rc.1]', ['1.9.9'], ['2.0.0']],
    ['(, 2.0.0-beta.2)', ['1.9.9'], ['2.0.0']],
    ['[4.3.0-preview01-final, 4.3.15)', ['4.3.0'], ['4.3.15']],
    ['[11.0.0-rc.1]', [], ['11.0.0']],
  ]) {
    for (const version of inside) assert.equal(inRange(version, range), true, `${version} in ${range}`);
    for (const version of outside) assert.equal(inRange(version, range), false, `${version} in ${range}`);
  }
});

test('a version with a preview label is an error, never not affected', () => {
  for (const version of ['1.5.0-preview.1', '3.0.0-rc.1', '1.5', 'latest', '', undefined]) {
    assert.throws(() => inRange(version, '[1.0.0, 2.0.0)'), /cannot be judged/, String(version));
  }
});

test('a range form that is not known is an error, never not affected', () => {
  for (const range of [
    '1.0.0',
    '[1.0.0, 2.0.0',
    '1.0.0, 2.0.0)',
    '(1.0.0)',
    '[, 2.0.0)',
    '[1.0.0, ]',
    '(, )',
    '[1.0.0,2.0.0)',
    '[1.0, 2.0)',
    '[1.0.*, 2.0.0)',
    '[1.0.0+build, 2.0.0)',
    '[2.0.0, 1.0.0]',
    '[1.0.0, 2.0.0), [3.0.0, )',
    '',
    undefined,
  ]) {
    assert.throws(() => inRange('5.0.0', range), /is not known/, String(range));
  }
});

const nuspecOf = (license) => `<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://schemas.microsoft.com/packaging/2011/08/nuspec.xsd">
  <metadata>
    <id>Sample</id>
    ${license}
  </metadata>
</package>`;
const expression = (text) => `<license type="expression">${text}</license>`;
const mit = nuspecOf(expression('MIT'));

const exceptionsName = 'tools/gates/package-exceptions.json';
const assetsName = 'OLMCP.Server/obj/project.assets.json';
const nuspecName = (name, version = '10.0.16') =>
  `${name.toLowerCase()}/${version}/${name.toLowerCase()}.nuspec`;

async function write(root, name, content) {
  await mkdir(dirname(join(root, name)), { recursive: true });
  await writeFile(join(root, name), content);
}

async function temporary(t, prefix) {
  const folder = await mkdtemp(join(tmpdir(), prefix));
  t.after(() => rm(folder, { recursive: true, force: true }));
  return folder;
}

// A restored project: the packs are in the second of two package folders.
async function project(t, { dependencies = twoPacks, nuspecs = {}, exceptions = [] } = {}) {
  const root = await temporary(t, 'olmcp-packs-');
  const cache = await temporary(t, 'olmcp-cache-');
  const folders = { [join(cache, 'first')]: {}, [join(cache, 'second')]: {} };
  if (dependencies !== null) await write(root, assetsName, JSON.stringify(assetsOf(dependencies, folders)));
  await write(root, exceptionsName, JSON.stringify(exceptions));
  for (const [name, content] of Object.entries({ [web]: mit, [runtime]: mit, ...nuspecs })) {
    if (content !== null) await write(join(cache, 'second'), nuspecName(name), content);
  }
  return { root, cache };
}

const indexAddress = 'https://api.nuget.org/v3/vulnerabilities/index.json';
const basePage = 'https://api.nuget.org/v3-vulnerabilities/sample/base.json';
const updatePage = 'https://api.nuget.org/v3-vulnerabilities/sample/update.json';
const advisory = (versions) => ({ url: 'https://advisories.example.test/1', severity: 2, versions });
const twoPages = [
  { '@name': 'base', '@id': basePage },
  { '@name': 'update', '@id': updatePage },
];
const otherPackages = { 'sample.other': [advisory('(, 2.0.0)')] };

const answer = (body, status = 200) => ({ ok: status === 200, status, json: async () => body });

async function gate({ root, cache }, { published = {}, index = twoPages, base = otherPackages, update = {} } = {}) {
  const requests = [];
  const output = [];
  const status = await run({
    root,
    now,
    fetch: async (url, options) => {
      requests.push({ url, headers: options.headers });
      const page = { [indexAddress]: index, [basePage]: base, [updatePage]: update }[url];
      if (page !== undefined) return typeof page === 'number' ? answer({}, page) : answer(page);
      const found = Object.entries(published).find(([name]) => url.includes(`/${name.toLowerCase()}/`));
      const date = found ? found[1] : old;
      return date === null ? answer({}, 404) : answer({ published: date });
    },
    wait: async () => {},
    log: (text) => output.push(text),
    report: (text) => output.push(text),
  });
  const text = output.join('\n');
  // The package folders hold a user name on a PC.
  for (const form of [cache, cache.replaceAll('\\', '/'), JSON.stringify(cache).slice(1, -1)]) {
    assert.ok(!text.includes(form), 'a package folder is in the output');
  }
  return { status, output: text, requests };
}

test('packs that are allowed, old enough and not listed pass and are named', async (t) => {
  const result = await gate(await project(t));

  assert.equal(result.status, 0, result.output);
  for (const name of [web, runtime]) {
    assert.ok(result.output.includes(`nuget ${name} 10.0.16: license MIT, published 2029-11-21`), result.output);
  }
  assert.match(result.output, /checked 2 runtime packs: 0 findings, 0 excepted/);
});

test('requests carry only package names and versions and a generic client name', async (t) => {
  const result = await gate(await project(t));

  assert.deepEqual(result.requests.map(({ url }) => url).sort(), [
    `https://api.nuget.org/v3/registration5-gz-semver2/${web.toLowerCase()}/10.0.16.json`,
    `https://api.nuget.org/v3/registration5-gz-semver2/${runtime.toLowerCase()}/10.0.16.json`,
    basePage,
    updatePage,
    indexAddress,
  ].sort());
  for (const { headers } of result.requests) {
    assert.deepEqual(headers, { 'user-agent': 'package-age-check', accept: 'application/json' });
  }
});

test('a license that is not allowed, a missing one or a license file is a finding', async (t) => {
  for (const [license, message] of [
    [expression('GPL-3.0-only'), /license GPL-3\.0-only is not allowed/],
    [expression('MIT AND LGPL-2.1-only'), /is not allowed/],
    ['', /no license/],
    ['<licenseUrl>https://licenses.example.test/MIT</licenseUrl>', /no license/],
    [`<!-- ${expression('MIT')} -->`, /no license/],
    [`${expression('MIT')}${expression('MIT')}`, /more than one license/],
    ['<license type="file">LICENSE.TXT</license>', /a license file, not a license expression/],
  ]) {
    const result = await gate(await project(t, { nuspecs: { [runtime]: nuspecOf(license) } }));

    assert.equal(result.status, 1, `${license} ${result.output}`);
    assert.ok(result.output.includes(`nuget ${runtime} 10.0.16: `), result.output);
    assert.match(result.output, message);
    assert.match(result.output, /checked 2 runtime packs: 1 findings, 0 excepted/);
  }
});

const exception = (kind) => ({
  system: 'nuget',
  name: runtime,
  version: '10.0.16',
  kind,
  reason: 'A made-up reason.',
  ruling: 'D-133',
});

test('a license exception lets the pack pass and names the ruling', async (t) => {
  const setup = await project(t, {
    nuspecs: { [runtime]: nuspecOf(expression('MS-PL')) },
    exceptions: [exception('license')],
  });

  const result = await gate(setup);

  assert.equal(result.status, 0, result.output);
  assert.match(result.output, /exception: nuget \S+ 10\.0\.16: license MS-PL is not allowed \(D-133\)/);
  assert.match(result.output, /0 findings, 1 excepted/);
});

test('a pack published 15 days ago passes, one second less is a finding', async (t) => {
  const setup = await project(t);

  assert.equal((await gate(setup, { published: { [runtime]: agoIso(15 * day) } })).status, 0);

  const young = await gate(setup, { published: { [runtime]: agoIso(15 * day - 1000) } });

  assert.equal(young.status, 1, young.output);
  assert.match(young.output, /nuget Microsoft\.NETCore\.App\.Runtime\.win-x64 10\.0\.16: published .* 14 days 23 hours old/);
});

test('a young pack with an age exception passes, a pack with no date does not', async (t) => {
  const setup = await project(t, { exceptions: [exception('age')] });

  const young = await gate(setup, { published: { [runtime]: agoIso(day) } });

  assert.equal(young.status, 0, young.output);
  assert.match(young.output, /exception: nuget \S+ 10\.0\.16: published .*\(D-133\)/);

  const unknown = await gate(setup, { published: { [runtime]: null } });

  assert.equal(unknown.status, 1, unknown.output);
  assert.match(unknown.output, /no publish date found/);
});

test('a pack that any page of the advisory list names for its version is a finding', async (t) => {
  const listed = { [runtime.toLowerCase()]: [advisory('[9.0.0, 9.0.20]'), advisory('[10.0.0, 10.0.16]'), advisory('[10.0.0, 10.0.16]')] };
  for (const pages of [{ base: listed }, { update: listed }]) {
    const result = await gate(await project(t), pages);

    assert.equal(result.status, 1, result.output);
    assert.ok(
      result.output.includes(`nuget ${runtime} 10.0.16: a known hole is listed for versions [10.0.0, 10.0.16]`),
      result.output,
    );
    assert.match(result.output, /checked 2 runtime packs: 1 findings, 0 excepted/);
  }
});

test('a listed pack whose ranges leave its version out passes', async (t) => {
  const update = { [web.toLowerCase()]: [advisory('[10.0.0, 10.0.16)'), advisory('[11.0.0, 11.0.0]')] };

  const result = await gate(await project(t), { update });

  assert.equal(result.status, 0, result.output);
});

test('an advisory list that cannot be read or has an unknown shape exits 2', async (t) => {
  const setup = await project(t);
  const named = (entry) => ({ [runtime.toLowerCase()]: entry });
  for (const [pages, message] of [
    [{ index: 503 }, /did not answer for the index \(HTTP 503\)/],
    [{ index: 404 }, /the index of the nuget\.org advisory list was not found/],
    [{ base: 503 }, /did not answer for page 1 \(HTTP 503\)/],
    [{ update: 404 }, /page 2 of the nuget\.org advisory list was not found/],
    [{ index: {} }, /unknown shape/],
    [{ index: [] }, /unknown shape/],
    [{ index: [{ '@name': 'base' }] }, /unknown shape/],
    [{ index: [{ '@id': 'https://other.example.test/base.json' }] }, /unknown shape/],
    [{ base: [] }, /unknown shape/],
    [{ base: 'text' }, /unknown shape/],
    [{ base: { data: {} } }, /unknown shape/],
    [{ base: named([{ url: 'https://advisories.example.test/1' }]) }, /unknown shape/],
    [{ base: {} }, /list is empty/],
    [{ base: named([advisory('10.0.16')]) }, /range 10\.0\.16 is not known/],
  ]) {
    const result = await gate(setup, pages);

    assert.equal(result.status, 2, `${JSON.stringify(pages)} ${result.output}`);
    assert.match(result.output, message);
    assert.match(result.output, /runtime pack check could not run/);
  }
});

test('an empty list of packs exits 2', async (t) => {
  const result = await gate(await project(t, { dependencies: [] }));

  assert.equal(result.status, 2, result.output);
  assert.match(result.output, /names no runtime packs/);
  assert.deepEqual(result.requests, []);
});

test('a missing restore file or nuspec says to run the restore first', async (t) => {
  for (const [options, message] of [
    [{ dependencies: null }, /project\.assets\.json is missing or cannot be read, run the restore first/],
    [
      { nuspecs: { [runtime]: null } },
      /the nuspec of \S+ 10\.0\.16 is missing or cannot be read, run the restore first/,
    ],
  ]) {
    const result = await gate(await project(t, options));

    assert.equal(result.status, 2, result.output);
    assert.match(result.output, message);
  }
});

test('a nuspec that cannot be read exits 2 and no package folder is printed', async (t) => {
  const setup = await project(t, { nuspecs: { [runtime]: null } });
  await mkdir(join(setup.cache, 'second', nuspecName(runtime)), { recursive: true });

  const result = await gate(setup);

  assert.equal(result.status, 2, result.output);
  assert.match(result.output, /cannot be read/);
});

test('the command runs the check on the project it sits in', async (t) => {
  const { root } = await project(t, { dependencies: null });
  for (const name of ['runtime-packs.mjs', 'comments.mjs', 'licenses.mjs', 'package-age.mjs']) {
    await copyFile(fileURLToPath(new URL(`./${name}`, import.meta.url)), join(root, 'tools/gates', name));
  }

  const result = spawnSync(process.execPath, [join(root, 'tools/gates/runtime-packs.mjs')], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: 60_000,
  });

  assert.equal(result.status, 2, `${result.stdout}${result.stderr}`);
  assert.match(result.stderr, /could not run: .*run the restore first/);
});

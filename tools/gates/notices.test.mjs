// Runs the notices script on a small fake package cache in a temporary folder.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import * as gate from './notices.mjs';
import { noticeOf, run, serverPackages } from './notices.mjs';

const script = fileURLToPath(new URL('./notices.mjs', import.meta.url));
const mitStart = 'Permission is hereby granted, free of charge';
const apacheStart = 'TERMS AND CONDITIONS FOR USE, REPRODUCTION, AND DISTRIBUTION';
const count = (text, part) => text.split(part).length - 1;

async function write(path, content) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, content);
}

const nuspec = ({ license = 'MIT', type = 'expression', copyright, authors = 'Sample Authors' }) =>
  [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<package xmlns="http://schemas.microsoft.com/packaging/2013/05/nuspec.xsd"><metadata>',
    authors === null ? '' : `<authors>${authors}</authors>`,
    license === null ? '<licenseUrl>https://example.test/terms</licenseUrl>' : `<license type="${type}">${license}</license>`,
    copyright === undefined ? '' : `<copyright>${copyright}</copyright>`,
    '</metadata></package>',
  ].join('\n');

const client = (name, extra = {}) => ({
  name,
  version: '1.0.0',
  identifier: 'MIT',
  text: `The license of ${name}.`,
  ...extra,
});

const mitText = readFileSync(new URL('./license-texts/MIT.txt', import.meta.url), 'utf8');
// The wording in one line, so that only the words have to agree.
const mitWording = mitText.slice(mitText.indexOf(mitStart)).split(/\s+/).join(' ').trim();
const viteEnd = '# Licenses of bundled dependencies';
const viteFile = (own) => `${own}\n\n${viteEnd}\nPlanted words of a build tool.\n`;

const esbuildLine = 'Copyright (c) 2020 Evan Wallace';
// The MIT words with the line breaks of a file.
const mitLines = mitText.slice(mitText.indexOf(mitStart)).replaceAll('\r', '').trimEnd();
const esbuildBlock = `MIT License\n\n${esbuildLine}\n\n${mitLines}`;
const thirdParty = (...blocks) => `${blocks.join('\n\n---\n\n')}\n`;
const before = 'Made-up words before the block.';
const after = 'Made-up words after the block.';
const rolldownFiles = (third) => ({ LICENSE: 'Own words of Rolldown.\n', 'THIRD-PARTY-LICENSE': third });
// The texts of every part that names this package.
function partsOf(notices, name) {
  const pieces = notices.split(`${'='.repeat(78)}\n`);
  return pieces.filter((_, at) => at % 2 === 0 && pieces[at - 1]?.split('\n').includes(name)).join('');
}

// The installed packages of the fixed list.
const installed = {
  tailwindcss: { version: '4.0.1', license: 'ISC', files: { LICENSE: 'Own words of Tailwind.\n' } },
  vite: { version: '8.0.2', license: 'ISC', files: { 'LICENSE.md': viteFile('Own words of Vite.') } },
  rolldown: { version: '1.2.3', license: 'ISC', files: rolldownFiles(thirdParty(before, esbuildBlock, after)) },
  '@fontsource-variable/red-hat-display': {
    version: '5.0.2',
    license: 'OFL-1.1',
    files: { LICENSE: 'Words of the heading font.\n\nEvery line of its terms.\n' },
  },
  '@fontsource-variable/red-hat-text': {
    version: '5.0.3',
    license: 'OFL-1.1',
    files: { LICENSE: 'Words of the text font.\n\nEvery line of its terms.\n' },
  },
};
const fonts = ['@fontsource-variable/red-hat-display', '@fontsource-variable/red-hat-text'];
// Stands in for the kept notice. The real one holds the MIT words, which some tests look for.
const keptFile = 'tools/gates/license-texts/es-module-shims.txt';
const keptWords = 'A made-up notice for es-module-shims.';
const runtimePack = {
  name: 'Microsoft.NETCore.App.Runtime.win-x64',
  version: '10.0.1',
  kind: 'runtimepack',
  files: { 'LICENSE.TXT': 'Words of the .NET runtime.' },
};

// Server packages: { name, version, kind, files, and the nuspec fields }.
// Tools: what differs from the installed packages above.
async function sample(
  t,
  { server = [{ name: 'Alpha.One' }], web = [client('web-one')], exceptions = [], tools = {}, runtime = true } = {},
) {
  const base = await mkdtemp(join(tmpdir(), 'olmcp-notices-'));
  t.after(() => rm(base, { recursive: true, force: true }));
  const root = join(base, 'root');
  const cache = join(base, 'private-cache');
  const published = join(base, 'app');
  const list = join(base, 'licenses.json');
  const output = join(base, 'out', 'THIRD-PARTY-NOTICES.txt');

  const libraries = { 'OLMCP.Server/1.0.0': { type: 'project' } };
  const packages = runtime && !server.some(({ name }) => name === runtimePack.name) ? [...server, runtimePack] : server;
  for (const { name, version = '1.0.0', kind = 'package', files = {}, ...spec } of packages) {
    const prefix = kind === 'runtimepack' ? 'runtimepack.' : '';
    libraries[`${prefix}${name}/${version}`] = { type: kind };
    const folder = join(cache, name.toLowerCase(), version);
    await write(join(folder, `${name.toLowerCase()}.nuspec`), nuspec(spec));
    for (const [file, content] of Object.entries(files)) await write(join(folder, file), content);
  }
  for (const [name, usual] of Object.entries(installed)) {
    const { files, ...fields } = { ...usual, ...tools[name] };
    const folder = join(root, 'olmcp.client/node_modules', name);
    await write(join(folder, 'package.json'), JSON.stringify({ name, ...fields }));
    for (const [file, content] of Object.entries(files)) await write(join(folder, file), content);
  }
  await write(join(published, 'OLMCP.Server.deps.json'), JSON.stringify({ libraries }));
  await write(list, JSON.stringify(web));
  await write(join(root, 'OLMCP.Server/obj/project.assets.json'), JSON.stringify({ packageFolders: { [cache]: {} } }));
  // D-05: the license of the fonts passes by name and version only.
  const fontExceptions = fonts.map((name) => exception('npm', name, installed[name].version));
  await write(join(root, 'tools/gates/package-exceptions.json'), JSON.stringify([...fontExceptions, ...exceptions]));
  await write(join(root, keptFile), `${keptWords}\n`);
  return { base, root, cache, published, list, output };
}

function build({ root, cache, published, list, output }) {
  const lines = [];
  const say = (line) => lines.push(line);
  const status = run([published, list, output], { root, log: say, report: say });
  const said = lines.join('\n');
  const notices = existsSync(output) ? readFileSync(output, 'utf8') : undefined;
  for (const text of [said, notices ?? '']) {
    assert.ok(!text.includes('private-cache') && !text.includes(cache), 'the cache path must not show');
  }
  return { status, said, notices };
}

async function passes(t, options) {
  const result = build(await sample(t, options));
  assert.equal(result.status, 0, result.said);
  return result.notices;
}

const exception = (system, name, version = '1.0.0') => ({
  system,
  name,
  version,
  kind: 'license',
  reason: 'Words.',
  ruling: 'D-12',
});

test('the server list holds every package and runtime pack, and no project', () => {
  const libraries = {
    'OLMCP.Server/1.0.0': { type: 'project' },
    'Alpha.One/2.0.0': { type: 'package' },
    'runtimepack.Microsoft.NETCore.App.Runtime.win-x64/10.0.1': { type: 'runtimepack' },
  };

  assert.deepEqual(serverPackages({ libraries }), [
    { name: 'Alpha.One', version: '2.0.0' },
    { name: 'Microsoft.NETCore.App.Runtime.win-x64', version: '10.0.1' },
  ]);
});

test('a missing, empty or unsafe server list is refused', () => {
  const runtimeEntry = { 'runtimepack.Microsoft.NETCore.App.Runtime.win-x64/10.0.1': { type: 'runtimepack' } };
  for (const deps of [
    {},
    { libraries: {} },
    { libraries: { 'OLMCP.Server/1.0.0': { type: 'project' } } },
    { libraries: { ...runtimeEntry, '../other/1.0.0': { type: 'package' } } },
    { libraries: { ...runtimeEntry, 'Alpha.One/../..': { type: 'package' } } },
    { libraries: { ...runtimeEntry, 'Alpha.One': { type: 'package' } } },
    { libraries: { 'Alpha.One/1.0.0': { type: 'package' } } },
    { libraries: { 'runtimepack.Microsoft.AspNetCore.App.Runtime.win-x64/10.0.1': { type: 'runtimepack' } } },
  ]) {
    assert.throws(() => serverPackages(deps), JSON.stringify(deps));
  }
});

test('a package is named with its own license file', async (t) => {
  const notices = await passes(t, {
    server: [{ name: 'Alpha.One', files: { 'LICENSE.md': 'Own words of Alpha.\r\nSecond line.\r\n' } }],
  });

  assert.match(notices, /Alpha\.One 1\.0\.0/);
  assert.match(notices, /Own words of Alpha\.\nSecond line\./);
  assert.equal(count(notices, mitStart), 1, 'only esbuild: its own file replaces the standard text');
  assert.ok(!notices.includes('\r'));
});

test('a folder that is named like a license file is read', async (t) => {
  const notices = await passes(t, { server: [{ name: 'Alpha.One', files: { 'LICENSE.txt/LICENSE': 'Words inside.' } }] });

  assert.match(notices, /Words inside\./);
  assert.equal(count(notices, mitStart), 1, 'only esbuild');
});

test('a package with no license file gets the standard MIT text and its copyright line', async (t) => {
  const notices = await passes(t, {
    server: [{ name: 'Alpha.One', copyright: '&#169; Sample &amp; Sons' }],
  });

  assert.ok(partsOf(notices, 'Alpha.One 1.0.0').includes(mitStart), notices);
  assert.ok(notices.includes('© Sample & Sons'), notices);
  assert.ok(!notices.includes('Sample Authors'), 'the authors stand in only without a copyright line');
});

test('a package with no license file and no copyright line gets the Apache text and its authors', async (t) => {
  const notices = await passes(t, { server: [{ name: 'Alpha.One', license: 'Apache-2.0' }] });

  assert.ok(notices.includes(apacheStart), notices);
  assert.match(notices, /Authors: Sample Authors/);
});

test('a client package is named with the text of the client list', async (t) => {
  const notices = await passes(t, { web: [client('web-one'), client('@scope/two', { identifier: 'ISC' })] });

  assert.match(notices, /web-one 1\.0\.0/);
  assert.match(notices, /The license of web-one\./);
  assert.match(notices, /@scope\/two 1\.0\.0/);
});

test('a runtime pack is named', async (t) => {
  const name = 'Microsoft.NETCore.App.Runtime.win-x64';
  const notices = await passes(t, {
    server: [{ name, version: '10.0.1', kind: 'runtimepack', files: { 'LICENSE.TXT': 'Runtime words.' } }],
  });

  assert.match(notices, /Microsoft\.NETCore\.App\.Runtime\.win-x64 10\.0\.1/);
  assert.match(notices, /Runtime words\./);
});

for (const file of [
  'THIRD-PARTY-NOTICES.TXT',
  'ThirdPartyNotices.md',
  'third_party_notice.txt',
  'NOTICE',
  'Notice.txt',
  'notices/THIRDPARTYNOTICES.txt',
  'Notices/more/words.md',
]) {
  test(`the file ${file} of a package is added`, async (t) => {
    const notices = await passes(t, {
      server: [{ name: 'Alpha.One', files: { [file]: 'Work of others in Alpha.', 'README.md': 'Only a readme.' } }],
    });

    assert.match(notices, /Work of others in Alpha\./);
    assert.ok(!notices.includes('Only a readme.'));
    assert.ok(partsOf(notices, 'Alpha.One 1.0.0').includes(mitStart), 'a notice file is not the license text');
  });
}

test('an rtf file is added as plain text', async (t) => {
  const rtf = [
    '{\\rtf1\\ansi\\ansicpg1252\\deff0{\\fonttbl{\\f0\\fswiss Tahoma;}}',
    '{\\colortbl ;\\red0\\green0\\blue255;}',
    '{\\*\\generator Riched20;}\\viewkind4\\uc1\\pard\\f0\\fs19 First line\\par',
    'Caf\\\'e9 \\{braces\\} and \\u8364?uro\\par',
    '{\\field{\\*\\fldinst{HYPERLINK https://example.test/hidden }}{\\fldrslt{shown link}}}\\par',
    '}',
  ].join('\r\n');

  const notices = await passes(t, { server: [{ name: 'Alpha.One', files: { 'ThirdPartyNotices.rtf': rtf } }] });

  assert.ok(notices.includes('First line\nCafé {braces} and €uro\nshown link'), notices);
  for (const word of ['Tahoma', 'Riched20', 'colortbl', 'hidden', '\\par', 'red0']) {
    assert.ok(!notices.includes(word), `${word} is not text`);
  }
});

test('a license that is a file passes only with an exception, and shows that file', async (t) => {
  const server = [{ name: 'Alpha.One', license: 'terms.txt', type: 'file', files: { 'terms.txt': 'Own terms.' } }];

  const refused = build(await sample(t, { server }));
  assert.equal(refused.status, 1, refused.said);
  assert.match(refused.said, /Alpha\.One 1\.0\.0.*not allowed/);

  const notices = await passes(t, { server, exceptions: [exception('nuget', 'Alpha.One')] });
  assert.match(notices, /Own terms\./);
});

test('an exception lets a named license pass, for a server and a client package', async (t) => {
  const notices = await passes(t, {
    server: [{ name: 'Alpha.One', license: 'MPL-2.0', files: { LICENSE: 'Server terms.' } }],
    web: [client('web-one', { identifier: 'MPL-2.0' })],
    exceptions: [exception('nuget', 'Alpha.One'), exception('npm', 'web-one')],
  });

  assert.match(notices, /Server terms\./);
  assert.match(notices, /The license of web-one\./);
});

for (const [what, options, why] of [
  ['with no license', { server: [{ name: 'Bad.One', license: null }] }, /no license/],
  [
    'with a license that is not allowed',
    { server: [{ name: 'Bad.One', license: 'GPL-3.0-only', files: { LICENSE: 'Words.' } }] },
    /not allowed/,
  ],
  ['with no copyright line and no authors', { server: [{ name: 'Bad.One', authors: null }] }, /no authors/],
  ['with no text', { server: [{ name: 'Bad.One', license: 'BSD-3-Clause' }] }, /no license text/],
  [
    'with only an empty license file and no standard text',
    { server: [{ name: 'Bad.One', license: 'ISC', files: { LICENSE: '  \n' } }] },
    /no license text/,
  ],
  [
    'with only a notice file',
    { server: [{ name: 'Bad.One', license: '0BSD', files: { NOTICE: 'Words.' } }] },
    /no license text/,
  ],
  ['of the client with no text', { web: [client('Bad.One', { text: undefined })] }, /no license text/],
  ['of the client with an empty text', { web: [client('Bad.One', { text: ' \n' })] }, /no license text/],
  ['of the client with no license', { web: [client('Bad.One', { identifier: undefined })] }, /no license/],
  ['of the client with a license that is not allowed', { web: [client('Bad.One', { identifier: 'GPL-3.0-only' })] }, /not allowed/],
]) {
  test(`a package ${what} ends with 1 and is named, and no file is left`, async (t) => {
    const made = await sample(t, options);
    await write(made.output, 'An older file.');

    const result = build(made);

    assert.equal(result.status, 1, result.said);
    assert.match(result.said, /Bad\.One 1\.0\.0/);
    assert.match(result.said, why);
    assert.equal(result.notices, undefined);
  });
}

test('every finding is reported at once, with the number of packages', async (t) => {
  const result = build(
    await sample(t, {
      server: [{ name: 'Bad.One', license: null }, { name: 'Bad.Two', license: 'ISC' }],
      web: [client('web-one')],
    }),
  );

  assert.equal(result.status, 1, result.said);
  assert.match(result.said, /Bad\.One/);
  assert.match(result.said, /Bad\.Two/);
  assert.match(result.said, /11 packages, 2 findings/);
});

test('a text shows once for packages that share it and the copyright line', async (t) => {
  const same = { copyright: 'Copyright Same Holder', files: { 'THIRD-PARTY-NOTICES.TXT': 'Shared notices.' } };
  const notices = await passes(t, {
    server: [
      { name: 'Alpha.One', ...same },
      { name: 'Alpha.Two', ...same },
      { name: 'Beta.One', copyright: 'Copyright Other Holder' },
    ],
  });

  assert.equal(count(notices, mitStart), 3, 'one for each copyright line, and esbuild');
  assert.equal(count(notices, 'Copyright Same Holder'), 1);
  assert.equal(count(notices, 'Shared notices.'), 1);
  assert.match(notices, /Alpha\.One 1\.0\.0\nAlpha\.Two 1\.0\.0\n/);
});

test('the entries are sorted by name and then version, whatever the order of the lists', async (t) => {
  const server = [
    { name: 'beta.Lib', version: '1.0.0' },
    { name: 'Alpha.One', version: '10.0.0' },
    { name: 'Alpha.One', version: '9.0.0' },
  ].map((item) => ({ ...item, files: { LICENSE: `Words of ${item.name} ${item.version}.` } }));
  const web = [client('web-one'), client('able')];

  const first = await passes(t, { server, web });
  const second = await passes(t, { server: [...server].reverse(), web: [...web].reverse() });

  assert.equal(first, second);
  const places = ['able', 'Alpha.One 9.0.0', 'Alpha.One 10.0.0', 'beta.Lib', 'web-one'].map((name) =>
    first.indexOf(`Words of ${name}`) >= 0 ? first.indexOf(`Words of ${name}`) : first.indexOf(`The license of ${name}.`),
  );
  assert.deepEqual(places, [...places].sort((a, b) => a - b), first);
  assert.ok(!places.includes(-1), first);
});

test('only the number of packages and findings is printed', async (t) => {
  const result = build(await sample(t));

  assert.equal(result.said, 'notices: 10 packages, 0 findings');
});

test('noticeOf gives the texts of one package, or what is wrong', async (t) => {
  const made = await sample(t, { server: [{ name: 'Alpha.One', copyright: 'Holder' }] });
  const folder = join(made.cache, 'alpha.one', '1.0.0');

  const good = noticeOf({ name: 'Alpha.One', version: '1.0.0', folder }, []);
  assert.deepEqual(good.problems, []);
  assert.equal(good.blocks.length, 1);
  assert.equal(good.blocks[0].line, 'Holder');
  assert.ok(good.blocks[0].text.includes(mitStart));

  await write(join(folder, 'alpha.one.nuspec'), nuspec({ license: null }));
  assert.deepEqual(noticeOf({ name: 'Alpha.One', version: '1.0.0', folder }, []).problems, ['no license']);
});

// The two standard texts stay word for word.
test('the standard texts are the published ones, with no copyright line of their own', () => {
  const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8').replaceAll('\r', '');
  const apache = createHash('sha256').update(read('./license-texts/Apache-2.0.txt')).digest('hex');
  const project = read('../../LICENSE').replace(/^Copyright \(c\).*\n\n/m, '');

  assert.equal(apache, 'cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30');
  assert.equal(read('./license-texts/MIT.txt'), project);
});

for (const [what, change] of [
  ['a missing client list', (made) => rm(made.list)],
  ['an empty client list', (made) => write(made.list, '[]')],
  ['a client list that is not a list', (made) => write(made.list, '{}')],
  ['a broken client list', (made) => write(made.list, '[{')],
  ['a client entry with no name', (made) => write(made.list, '[{ "version": "1.0.0" }]')],
  ['a missing deps file', (made) => rm(join(made.published, 'OLMCP.Server.deps.json'))],
  ['a broken deps file', (made) => write(join(made.published, 'OLMCP.Server.deps.json'), '{')],
  ['an empty deps file', (made) => write(join(made.published, 'OLMCP.Server.deps.json'), '{ "libraries": {} }')],
  ['a package that is not in the cache', (made) => rm(join(made.cache, 'alpha.one'), { recursive: true })],
  ['a missing assets file', (made) => rm(join(made.root, 'OLMCP.Server/obj/project.assets.json'))],
  ['a broken assets file', (made) => write(join(made.root, 'OLMCP.Server/obj/project.assets.json'), '{')],
  ['a missing exception list', (made) => rm(join(made.root, 'tools/gates/package-exceptions.json'))],
  ['a missing kept notice', (made) => rm(join(made.root, keptFile))],
]) {
  test(`${what} ends with 2`, async (t) => {
    const made = await sample(t);
    await change(made);

    const result = build(made);

    assert.equal(result.status, 2, result.said);
    assert.match(result.said, /could not run/);
    assert.equal(result.notices, undefined);
  });
}

test('a license file outside the package is not read', async (t) => {
  const made = await sample(t, {
    server: [{ name: 'Alpha.One', license: '../../outside.txt', type: 'file' }],
    exceptions: [exception('nuget', 'Alpha.One')],
  });
  await write(join(made.cache, 'outside.txt'), 'Words from outside.');

  const result = build(made);

  assert.equal(result.status, 1, result.said);
  assert.match(result.said, /Alpha\.One 1\.0\.0: no license text/);
});

test('a missing argument ends with 2', () => {
  const result = spawnSync(process.execPath, [script, 'one', 'two'], { encoding: 'utf8', timeout: 60_000 });

  assert.equal(result.status, 2, result.stderr);
});

// D-158: parts of these ship, and the build list names none. Only the stylesheet imports the fonts.
test('the fixed list names Tailwind CSS, Vite, Rolldown and the two fonts', () => {
  assert.deepEqual(
    gate.shippedTools?.map(({ name }) => name),
    ['tailwindcss', 'vite', 'rolldown', ...fonts],
  );
});

test('both fonts are named with the whole text of their license, though the client list leaves them out', async (t) => {
  const notices = await passes(t, { web: [client('web-one')] });

  for (const name of fonts) {
    const { version, files } = installed[name];
    assert.ok(partsOf(notices, `${name} ${version}`).includes(files.LICENSE.trimEnd()), `${name}\n${notices}`);
  }
});

test('the packages of the fixed list are named with their installed version and text', async (t) => {
  const notices = await passes(t);

  assert.match(notices, /tailwindcss 4\.0\.1/);
  assert.match(notices, /Own words of Tailwind\./);
  assert.match(notices, /vite 8\.0\.2/);
  assert.match(notices, /Own words of Vite\./);
  assert.match(notices, /rolldown 1\.2\.3/);
  assert.match(notices, /Own words of Rolldown\./);
});

test('of the license file of Vite only its own part is shown', async (t) => {
  const own = `MIT License\n\nCopyright (c) Sample Vite Holder\n\n${mitWording}`;
  const notices = await passes(t, { tools: { vite: { license: 'MIT', files: { 'LICENSE.md': viteFile(own) } } } });

  assert.ok(notices.includes('Copyright (c) Sample Vite Holder'), notices);
  assert.ok(partsOf(notices, 'vite 8.0.2').includes(mitWording), notices);
  assert.ok(!notices.includes(viteEnd), notices);
  assert.ok(!notices.includes('Planted words'), notices);
});

for (const [what, name, change, why] of [
  ['with no end of its own part', 'vite', { files: { 'LICENSE.md': 'Own words of Vite.' } }, /no line # Licenses of bundled/],
  [
    'whose own part ends before the MIT text',
    'vite',
    { license: 'MIT', files: { 'LICENSE.md': `Words.\n${viteEnd}\n${mitWording}\n` } },
    /not the whole MIT license/,
  ],
  [
    'with only a part of the MIT text',
    'tailwindcss',
    { license: 'MIT', files: { LICENSE: mitWording.slice(0, 200) } },
    /not the whole MIT license/,
  ],
  ['with a license that is not allowed', 'tailwindcss', { license: 'GPL-3.0-only' }, /not allowed/],
  ['with no license', 'tailwindcss', { license: undefined }, /no license/],
  ['with no license file', 'tailwindcss', { files: {} }, /no license text/],
  ['with an empty license file', 'tailwindcss', { files: { LICENSE: '  \n' } }, /no license text/],
  ...fonts.map((name) => ['with no license file', name, { files: {} }, /no license text/]),
]) {
  test(`the package ${name} of the fixed list ${what} ends with 1 and is named, and no file is left`, async (t) => {
    const made = await sample(t, { tools: { [name]: change } });
    await write(made.output, 'An older file.');

    const result = build(made);

    assert.equal(result.status, 1, result.said);
    assert.ok(result.said.includes(`${name} ${installed[name].version}: `), result.said);
    assert.match(result.said, why);
    assert.equal(result.notices, undefined);
  });
}

const manifest = (made, name) => join(made.root, 'olmcp.client/node_modules', name, 'package.json');

for (const [what, name, change] of [
  ['that is not installed', 'tailwindcss', (made) => rm(dirname(manifest(made, 'tailwindcss')), { recursive: true })],
  ['with a broken package.json', 'vite', (made) => write(manifest(made, 'vite'), '{')],
  [
    'whose package.json gives another name',
    'vite',
    (made) => write(manifest(made, 'vite'), '{ "name": "other", "version": "1.0.0", "license": "MIT" }'),
  ],
]) {
  test(`a package of the fixed list ${what} ends with 2`, async (t) => {
    const made = await sample(t);
    await write(made.output, 'An older file.');
    await change(made);

    const result = build(made);

    assert.equal(result.status, 2, result.said);
    assert.match(result.said, /could not run/);
    assert.ok(result.said.includes(name), result.said);
    assert.ok(!result.said.includes(made.base) && !result.said.includes('node_modules'), 'no path may show');
    assert.equal(result.notices, undefined);
  });
}

// D-159: without the pack of the runtime itself, the .NET license would be missing.
const aspNetPack = { ...runtimePack, name: 'Microsoft.AspNetCore.App.Runtime.win-x64' };

for (const [what, server] of [
  ['no runtime pack', [{ name: 'Alpha.One' }]],
  ['only the runtime pack of ASP.NET Core', [{ name: 'Alpha.One' }, aspNetPack]],
]) {
  test(`a server list with ${what} ends with 2`, async (t) => {
    const made = await sample(t, { server, runtime: false });
    await write(made.output, 'An older file.');

    const result = build(made);

    assert.equal(result.status, 2, result.said);
    assert.match(result.said, /\.NET runtime is missing/);
    assert.equal(result.notices, undefined);
  });
}

// D-170: a small piece of it is in the script that ships, inside Rolldown.
test('es-module-shims has its own part with the kept notice', async (t) => {
  const notices = await passes(t);

  assert.ok(notices.includes(`es-module-shims 0.12.2\n${'='.repeat(78)}\n\n${keptWords}\n`), notices);
});

test('the kept notice of es-module-shims is the published one', () => {
  const kept = readFileSync(new URL('./license-texts/es-module-shims.txt', import.meta.url), 'utf8').replaceAll('\r', '');
  const hash = createHash('sha256').update(kept).digest('hex');

  assert.equal(hash, '13dc18f97f767475f7ad48fdd12a2e45be30fb309c604730f406f625cf7d8f7f');
});

test('the locked Rolldown is the one whose preload helper was read', () => {
  const lock = JSON.parse(readFileSync(new URL('../../olmcp.client/package-lock.json', import.meta.url), 'utf8'));
  const locked = Object.entries(lock.packages).filter(([path]) => /(^|\/)node_modules\/rolldown$/.test(path));

  assert.ok(locked.length > 0, 'the lock file has no rolldown');
  for (const [path, { version }] of locked) {
    const todo = `${path} is ${version}. Read its preload helper again (see shims in notices.mjs), then change the version there.`;
    assert.equal(version, gate.shims?.rolldown, todo);
  }
});

// D-186: one shipped line very likely comes from it. Its notice is in a file of Rolldown.
test('esbuild has its own part with its block of the file of Rolldown, and no other block', async (t) => {
  const notices = await passes(t);

  assert.ok(notices.includes(`esbuild in rolldown 1.2.3\n${'='.repeat(78)}\n\n${esbuildBlock}\n`), notices);
  assert.ok(!notices.includes(before) && !notices.includes(after), notices);
});

const thirdPartyFile = (made) => join(dirname(manifest(made, 'rolldown')), 'THIRD-PARTY-LICENSE');

for (const [what, change, why] of [
  ['that is missing', (made) => rm(thirdPartyFile(made)), /is missing or cannot be read/],
  ['with no block of esbuild', (made) => write(thirdPartyFile(made), thirdParty(before, after)), /found 0/],
  [
    'that has the copyright line only inside a sentence',
    (made) => write(thirdPartyFile(made), thirdParty(`As in ${esbuildLine}, see above.\n\n${mitLines}`)),
    /found 0/,
  ],
  ['with two blocks of esbuild', (made) => write(thirdPartyFile(made), thirdParty(esbuildBlock, esbuildBlock)), /found 2/],
]) {
  test(`a file of Rolldown ${what} ends with 2, and no file is left`, async (t) => {
    const made = await sample(t);
    await write(made.output, 'An older file.');
    await change(made);

    const result = build(made);

    assert.equal(result.status, 2, result.said);
    assert.match(result.said, /could not run: .*THIRD-PARTY-LICENSE of rolldown/);
    assert.match(result.said, why);
    assert.ok(!result.said.includes(made.base) && !result.said.includes('node_modules'), 'no path may show');
    assert.equal(result.notices, undefined);
  });
}

test('a block of esbuild without the whole MIT license ends with 1, and no file is left', async (t) => {
  const cut = thirdParty(before, `${esbuildLine}\n\n${mitLines.slice(0, 200)}`);
  const made = await sample(t, { tools: { rolldown: { files: rolldownFiles(cut) } } });
  await write(made.output, 'An older file.');

  const result = build(made);

  assert.equal(result.status, 1, result.said);
  assert.match(result.said, /esbuild in rolldown 1\.2\.3: its text is not the whole MIT license/);
  assert.equal(result.notices, undefined);
});

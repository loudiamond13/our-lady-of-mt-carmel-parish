// Checks sample packages in throwaway folders. Needs both scanners in tools/bin.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { randomInt } from 'node:crypto';
import { cp, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { checkPaths, run } from './package-content.mjs';

const script = fileURLToPath(new URL('./package-content.mjs', import.meta.url));
const toolsDir = fileURLToPath(new URL('..', import.meta.url));

const settings = '{\n  "AllowedHosts": "*"\n}\n';
const hidden = (...names) => names.map((name) => `<add segment="${name}" />`).join('');
const webConfig = (inside) =>
  `<configuration><system.webServer><security><requestFiltering>${inside}</requestFiltering></security></system.webServer></configuration>\n`;
const goodWebConfig = webConfig(`<hiddenSegments>${hidden('logs', 'keep')}</hiddenSegments>`);
const needed = [
  'app/OLMCP.Server.exe',
  'app/OLMCP.Server.dll',
  'app/OLMCP.Server.deps.json',
  'app/coreclr.dll',
  'app/Microsoft.Data.SqlClient.dll',
  'app/appsettings.json',
  'app/web.config',
  'app/wwwroot/index.html',
  'database/migrations.sql',
  'THIRD-PARTY-NOTICES.txt',
];
const script1 = 'app/wwwroot/assets/index-Ab12.js';
// The publish step makes both copies itself.
const good = [...needed, script1, `${script1}.br`, `${script1}.gz`];

async function write(folder, name, content) {
  await mkdir(dirname(join(folder, name)), { recursive: true });
  await writeFile(join(folder, name), content);
}

// A root with the tracked settings file, and a good package in it.
async function makePackage(t) {
  const root = await mkdtemp(join(tmpdir(), 'olmcp-package-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const folder = join(root, 'package');
  await write(root, 'OLMCP.Server/appsettings.json', settings);
  const contents = { 'app/appsettings.json': settings, 'app/web.config': goodWebConfig };
  for (const name of good) await write(folder, name, contents[name] ?? 'words\n');
  return {
    root,
    folder,
    add: (name, content = 'words\n') => write(folder, name, content),
    remove: (name) => rm(join(folder, name), { recursive: true, force: true }),
  };
}

const noScan = () => [];

function check({ root, folder }, scan = noScan) {
  const lines = [];
  const say = (line) => lines.push(line);
  const status = run([folder], { root, scan, log: say, report: say });
  return { status, output: lines.join('\n') };
}

// Real scanners, not the stand-in.
function checkForReal({ root, folder }) {
  const lines = [];
  const say = (line) => lines.push(line);
  const status = run([folder], { root, log: say, report: say });
  return { status, output: lines.join('\n') };
}

function refused(result, name) {
  assert.equal(result.status, 1, result.output);
  assert.ok(result.output.includes(name), result.output);
}

// Built at run time so that no secret-looking text is stored in this file.
function fakeSecret() {
  const pair = () => `${'bcdfghjkqz'[randomInt(10)]}${randomInt(10)}`;
  const value = Array.from({ length: 32 }, pair).join('');
  return { value, line: `${['api', 'key'].join('_')} = "${value}"` };
}

test('a good package passes, with the real scanners', async (t) => {
  const result = checkForReal(await makePackage(t));

  assert.equal(result.status, 0, result.output);
});

test('the list of a good package has no findings', () => {
  assert.deepEqual(checkPaths(['app/', 'app/wwwroot/', 'database/', ...good]), []);
});

for (const name of needed) {
  test(`a package without ${name} is refused`, async (t) => {
    const sample = await makePackage(t);
    await sample.remove(name);

    refused(check(sample), name);
  });

  test(`a package with an empty ${name} is refused`, async (t) => {
    const sample = await makePackage(t);
    await sample.add(name, '');

    refused(check(sample), name);
  });
}

test('a package without a script file of the web page is refused', async (t) => {
  const sample = await makePackage(t);
  await sample.remove(script1);

  refused(check(sample), 'app/wwwroot');

  await sample.add('app/other.js');
  refused(check(sample), 'app/wwwroot');

  await sample.add(script1, '');
  refused(check(sample), 'app/wwwroot');
});

for (const name of [
  '.env',
  'app/.env',
  'app/.ENV.local',
  'app/server.pfx',
  'app/server.PEM',
  'app/private.key',
  'app/run.log',
  'app/OLMCP.Server.csproj.user',
  'app/secrets.json',
  'app/appsettings.Development.json',
  'app/APPSETTINGS.development.JSON',
  'app/appsettings.Production.json',
  'app/wwwroot/appsettings.local.json',
  'app/msalruntime.dll',
  'app/runtimes/win-x64/native/MsalRuntime_x86.dll',
  'app/Microsoft.Identity.Client.NativeInterop.dll',
  'app/wwwroot/.vite/manifest.json',
  'app/.git/config',
  'app/Logs/today.txt',
  'app/Keep/marker.txt',
  'app/wwwroot/data/keep/marker.txt',
  'database/old.log',
]) {
  test(`${name} is refused`, async (t) => {
    const sample = await makePackage(t);
    await sample.add(name);

    const result = check(sample);

    assert.equal(result.status, 1, result.output);
    // A banned folder is named itself.
    const named = /^(.*?(?:\.vite|\.git|Logs|Keep|keep))\//.exec(name)?.[1] ?? name;
    assert.ok(result.output.includes(named), result.output);
  });
}

// D-159: only the script may be in database, and no license list in the page folder.
for (const [name, named] of [
  ['database/site.bak', 'database/site.bak'],
  ['database/migrations.sql.txt', 'database/migrations.sql.txt'],
  ['database/old/migrations.sql', 'database/old'],
]) {
  test(`${name} is refused`, async (t) => {
    const sample = await makePackage(t);
    await sample.add(name);

    refused(check(sample), `"${named}": only migrations.sql may be in database`);
  });
}

test('an empty folder in database is refused', async (t) => {
  const sample = await makePackage(t);
  await mkdir(join(sample.folder, 'database', 'extra'));

  refused(check(sample), '"database/extra": only migrations.sql may be in database');
});

for (const name of ['app/wwwroot/licenses.json', 'app/wwwroot/assets/LICENSES.json']) {
  test(`${name} is refused`, async (t) => {
    const sample = await makePackage(t);
    await sample.add(name);

    refused(check(sample), `"${name}": not allowed in the package`);
  });
}

// D-207: none of these belongs in a deploy, in any folder and any letter case.
const notAllowed = [
  'app/server.p12',
  'app/server.P8',
  'app/wwwroot/server.ppk',
  'app/server.jks',
  'app/server.KeyStore',
  'app/id_rsa',
  'app/keys/ID_DSA',
  'app/wwwroot/id_ecdsa',
  'app/id_ed25519',
  'app/wwwroot/assets/index-Ab12.js.map',
  'app/site.bak',
  'app/site.bacpac',
  'app/site.dacpac',
  'app/site.trn',
  'app/site.MDF',
  'app/site.ndf',
  'app/site.ldf',
  'app/wwwroot/site.db',
  'app/site.db3',
  'app/site.sqlite',
  'app/site.sqlite3',
  'app/wwwroot/site.ZIP',
  'app/site.7z',
  'app/site.rar',
  'app/site.tar',
  'app/site.tgz',
  'app/site.bz2',
  'app/site.xz',
  'app/site.zst',
  'app/wwwroot/site.db-wal',
  'app/wwwroot/site.db-shm',
  'app/wwwroot/site.sqlite-wal',
  'app/wwwroot/site.SQLITE-SHM',
  'app/wwwroot/memory.dmp',
  'app/wwwroot/tool.nupkg',
  'app/wwwroot/tool.jar',
  'app/wwwroot/tool.war',
  'app/wwwroot/tool.cab',
  'app/wwwroot/site.lz4',
  'app/wwwroot/words.kdbx',
  'app/wwwroot/server.pk12',
  'app/wwwroot/server.pkcs12',
  'app/wwwroot/server.pvk',
  'app/.npmrc',
  'app/wwwroot/assets/.NPMRC',
  'app/dump.sql',
  'app/wwwroot/data/site.SQL',
  'app/app_offline.htm',
  'app/wwwroot/APP_OFFLINE.HTM',
  'app/wwwroot/assets/App_Offline.htm',
];

for (const name of notAllowed) {
  test(`${name} has no place in a package`, async (t) => {
    const sample = await makePackage(t);
    await sample.add(name);

    refused(check(sample), `"${name}": not allowed in the package`);
  });
}

test('a folder with the name of a key file is refused', async (t) => {
  const sample = await makePackage(t);
  await sample.add('app/old.PEM/words.txt');

  refused(check(sample), '"app/old.PEM": not allowed in the package');
});

const compressed = 'only the copy of a file beside it in app/wwwroot may be compressed';

for (const [what, name, beside = []] of [
  ['a dump with no file beside it', 'app/wwwroot/dump.sql.gz'],
  ['an archive', 'app/wwwroot/site.tar.gz'],
  ['a copy with no file beside it', 'app/wwwroot/assets/other.js.br'],
  ['a copy in capitals with no file beside it', 'app/wwwroot/other.css.GZ'],
  ['a copy of a copy', `${script1}.gz.br`],
  ['a copy outside the page folder', 'app/tool.js.gz', ['app/tool.js']],
  ['a copy of the database script', 'database/migrations.sql.br'],
]) {
  test(`${what} is refused: ${name}`, async (t) => {
    const sample = await makePackage(t);
    for (const file of [...beside, name]) await sample.add(file);

    refused(check(sample), `"${name}": ${compressed}`);
  });
}

for (const [name, copy] of [
  ['app/wwwroot/assets/index-Ab12.js.map', '.br'],
  ['app/wwwroot/dump.sql', '.gz'],
  ['app/wwwroot/server.pem', '.gz'],
]) {
  test(`${name} is refused by its own name when its copy lies beside it`, async (t) => {
    const sample = await makePackage(t);
    await sample.add(name);
    await sample.add(`${name}${copy}`);

    refused(check(sample), `"${name}": not allowed in the package`);
  });
}

test('copies in capitals and names that only hold such a word have no findings', () => {
  const paths = [
    'app/wwwroot/site.css',
    'app/wwwroot/site.css.BR',
    'app/wwwroot/site.css.Gz',
    'app/wwwroot/assets/map.js',
    'app/wwwroot/assets/zip-code.js',
    'app/wwwroot/assets/zip-code.js.br',
    'app/wwwroot/db',
    'app/sql.dll',
    'app/key.json',
  ];

  assert.deepEqual(checkPaths([...good, ...paths]), []);
});

for (const name of ['logs', 'keep']) {
  test(`an empty ${name} folder is refused`, async (t) => {
    const sample = await makePackage(t);
    await mkdir(join(sample.folder, 'app', name));

    refused(check(sample), `"app/${name}": not allowed in the package`);
  });
}

for (const [what, content, missing] of [
  ['hides no folder', webConfig(''), ['logs', 'keep']],
  ['hides only logs', webConfig(`<hiddenSegments>${hidden('logs')}</hiddenSegments>`), ['keep']],
  ['hides only keep', webConfig(`<hiddenSegments>${hidden('keep')}</hiddenSegments>`), ['logs']],
  ['names them in a comment', webConfig(`<!-- <hiddenSegments>${hidden('logs', 'keep')}</hiddenSegments> -->`), ['logs', 'keep']],
  ['names them outside the hidden list', webConfig(`<hiddenSegments></hiddenSegments>${hidden('logs', 'keep')}`), ['logs', 'keep']],
]) {
  test(`a web.config that ${what} is refused`, async (t) => {
    const sample = await makePackage(t);
    await sample.add('app/web.config', content);

    const result = check(sample);

    for (const name of missing) refused(result, `"app/web.config": does not hide the folder ${name}`);
    assert.equal(result.output.match(/does not hide/g).length, missing.length, result.output);
  });
}

test('every web.config of the package is checked', async (t) => {
  const sample = await makePackage(t);
  await sample.add('app/wwwroot/Web.Config', webConfig(''));

  refused(check(sample), '"app/wwwroot/Web.Config": does not hide the folder logs');
});

test('the tracked web.config hides both folders', async (t) => {
  const sample = await makePackage(t);
  await sample.add('app/web.config', await readFile(join(toolsDir, '..', 'OLMCP.Server', 'web.config')));

  const result = check(sample);

  assert.equal(result.status, 0, result.output);
});

for (const [what, make] of [
  ['file', (sample) => sample.add('readme.txt')],
  ['folder', (sample) => sample.add('extra/words.txt')],
  ['empty folder', (sample) => mkdir(join(sample.folder, 'extra'))],
]) {
  test(`an extra ${what} at the top is refused`, async (t) => {
    const sample = await makePackage(t);
    await make(sample);

    refused(check(sample), what === 'file' ? 'readme.txt' : 'extra');
  });
}

test('a link to another place is refused and not followed', async (t) => {
  const sample = await makePackage(t);
  await write(sample.root, 'outside/inner.pem', 'words\n');
  await symlink(join(sample.root, 'outside'), join(sample.folder, 'app', 'linked'), 'junction');

  const result = check(sample);

  refused(result, 'app/linked');
  assert.match(result.output, /link/);
  assert.ok(!result.output.includes('inner.pem'), result.output);
});

test('an empty or missing package folder is refused', async (t) => {
  const sample = await makePackage(t);
  const empty = join(sample.root, 'empty');
  await mkdir(empty);

  for (const folder of [empty, join(sample.root, 'none')]) {
    const result = check({ root: sample.root, folder });
    assert.equal(result.status, 1, result.output);
    assert.match(result.output, /empty or missing/);
  }
});

test('settings that differ from the tracked file are refused', async (t) => {
  const sample = await makePackage(t);
  await sample.add('app/appsettings.json', settings.replaceAll('*', 'other'));

  const result = check(sample);

  refused(result, 'app/appsettings.json');
  assert.match(result.output, /differs/);
});

for (const key of ['ConnectionStrings', 'connectionstrings', 'CONNECTIONSTRINGS:Main']) {
  test(`settings with the key ${key} are refused, also when the tracked file has it`, async (t) => {
    const sample = await makePackage(t);
    const content = `{\n  // words\n  "${key}": {},\n}\n`;
    await sample.add('app/appsettings.json', content);
    await write(sample.root, 'OLMCP.Server/appsettings.json', content);

    const result = check(sample);

    refused(result, 'app/appsettings.json');
    assert.match(result.output, /connection strings/);
    assert.ok(!result.output.includes('differs'), result.output);
  });
}

// The lock is on when nothing is set, so the package brings no setting of it (D-244).
for (const key of ['Preview', 'preview:Lock', 'PREVIEW', 'Site', 'site:Address', 'SITE']) {
  test(`settings with the key ${key} are refused, also when the tracked file has it`, async (t) => {
    const sample = await makePackage(t);
    const content = `{\n  // words\n  "${key}": {},\n}\n`;
    await sample.add('app/appsettings.json', content);
    await write(sample.root, 'OLMCP.Server/appsettings.json', content);

    const result = check(sample);

    refused(result, 'app/appsettings.json');
    assert.match(result.output, /Preview or Site/);
    assert.ok(!result.output.includes('differs'), result.output);
  });
}

test('the words Preview and Site as values are not a setting', async (t) => {
  const sample = await makePackage(t);
  const content = '{\n  "Name": "Preview",\n  "Other": ["Site"],\n  "WebSite": {}\n}\n';
  await sample.add('app/appsettings.json', content);
  await write(sample.root, 'OLMCP.Server/appsettings.json', content);

  const result = check(sample);

  assert.equal(result.status, 0, result.output);
});

const published = (inside, start = '') =>
  webConfig(`<hiddenSegments>${hidden('logs', 'keep')}</hiddenSegments>`).replace(
    '</system.webServer>',
    `<aspNetCore processPath=".\\OLMCP.Server.exe" ${start} hostingModel="inprocess">${inside}</aspNetCore></system.webServer>`,
  );
const variable = (name) =>
  `<environmentVariables><environmentVariable name="${name}" value="words" /></environmentVariables>`;

for (const [title, config] of [
  ['a variable that switches the lock', published(variable('Preview__Lock'))],
  ['a variable of the code in small letters', published(variable('preview__code'))],
  ['a variable of the site address', published(variable('Site__Address'))],
  ['a variable that names the environment', published(variable('ASPNETCORE_ENVIRONMENT'))],
  ['the other variable that names the environment', published(variable('DOTNET_ENVIRONMENT'))],
  ['a setting on the start command', published('', 'arguments="--Preview:Lock=off"')],
  ['the lock behind the first prefix that the app reads', published(variable('ASPNETCORE_Preview__Lock'))],
  ['the lock behind the other prefix', published(variable('DOTNET_Preview__Lock'))],
  ['a name in single quotes', published(variable('ASPNETCORE_ENVIRONMENT').replaceAll('"', "'"))],
  ['the environment on the start command', published('', 'arguments="--environment Development"')],
  ['the environment after a slash', published('', 'arguments="/environment Development"')],
  ['the environment with no sign before it', published('', 'arguments="environment=Development"')],
]) {
  test(`a web.config with ${title} is refused`, async (t) => {
    const sample = await makePackage(t);
    await sample.add('app/web.config', config);

    const result = check(sample);

    refused(result, 'app/web.config');
    assert.match(result.output, /could open the lock/);
  });
}

test('the web.config of the publish step passes', async (t) => {
  const sample = await makePackage(t);
  await sample.add('app/web.config', `<!-- Preview:Lock -->\n${published('', 'stdoutLogEnabled="false"')}`);

  const result = check(sample);

  assert.equal(result.status, 0, result.output);
});

test('a web.config with a variable that opens nothing passes', async (t) => {
  const sample = await makePackage(t);
  await sample.add('app/web.config', published(variable('DOTNET_GCHeapHardLimit')));

  const result = check(sample);

  assert.equal(result.status, 0, result.output);
});

test('a planted value in the settings and in the database script is found by both scanners', async (t) => {
  const sample = await makePackage(t);
  const inSettings = fakeSecret();
  const inScript = fakeSecret();
  await sample.add('app/appsettings.json', `{\n  "${['Api', 'Key'].join('')}": "${inSettings.value}"\n}\n`);
  await sample.add('database/migrations.sql', `-- ${inScript.line}\n`);

  const result = checkForReal(sample);

  for (const scanner of ['betterleaks', 'gitleaks']) {
    for (const name of ['app/appsettings.json', 'database/migrations.sql']) {
      assert.match(result.output, new RegExp(`${scanner}: \\S+ in "${name}"`), result.output);
    }
  }
  assert.equal(result.status, 1, result.output);
  for (const { value } of [inSettings, inScript]) {
    assert.ok(!result.output.includes(value.slice(0, 12)), 'the value must not be printed');
  }
});

// The scanners skip these names, and read a long line in blocks.
test('a planted value is found under names that the scanners skip, and in a long file', async (t) => {
  const sample = await makePackage(t);
  const names = [
    'app/wwwroot/favicon.svg',
    'app/wwwroot/jquery-3.js',
    'app/wwwroot/node_modules/thing/index.js',
    'app/wwwroot/package-lock.json',
    'app/wwwroot/assets/long-Cd34.js',
  ];
  const secrets = names.map(() => fakeSecret());
  for (const [index, name] of names.entries()) {
    const before = name.includes('long') ? 'ab '.repeat(33_333) : '';
    await sample.add(name, `${before}${secrets[index].line}\n`);
  }

  const result = checkForReal(sample);

  assert.equal(result.status, 1, result.output);
  for (const [index, name] of names.entries()) {
    assert.ok(result.output.includes(`"${name}"`), `${name}\n${result.output}`);
    assert.ok(!result.output.includes(secrets[index].value.slice(0, 12)), 'the value must not be printed');
  }
});

test('a planted value in a text saved as UTF-16 is found', async (t) => {
  const sample = await makePackage(t);
  const secret = fakeSecret();
  await sample.add('database/migrations.sql', Buffer.from(`\uFEFF-- ${secret.line}\n`, 'utf16le'));

  refused(checkForReal(sample), '"database/migrations.sql"');
});

test('a scanner that fails ends with 2', async (t) => {
  const sample = await makePackage(t);

  const result = check(sample, () => {
    throw new Error('gitleaks failed: words');
  });

  assert.equal(result.status, 2, result.output);
  assert.match(result.output, /could not run: gitleaks failed/);
});

test('a missing scanner ends with 2, and so does a missing folder name', async (t) => {
  const sample = await makePackage(t);
  const copy = await mkdtemp(join(tmpdir(), 'olmcp-tools-'));
  t.after(() => rm(copy, { recursive: true, force: true }));
  await cp(toolsDir, join(copy, 'tools'), { recursive: true, filter: (source) => basename(source) !== 'bin' });
  await write(copy, 'OLMCP.Server/appsettings.json', settings);
  const start = (path, args) => spawnSync(process.execPath, [path, ...args], { encoding: 'utf8', timeout: 60_000 });

  const missing = start(join(copy, 'tools', 'gates', 'package-content.mjs'), [sample.folder]);
  const unnamed = start(script, []);

  assert.equal(missing.status, 2, missing.stderr);
  assert.match(missing.stderr, /tools\/get-tools\.sh betterleaks/);
  assert.equal(unnamed.status, 2, unnamed.stderr);
});

// The names of the scanners that a run asks for, and how it ends.
async function scannersUsed(t, ...choice) {
  const { root, folder } = await makePackage(t);
  const used = [];
  const lines = [];
  const say = (line) => lines.push(line);
  const scan = (scanner) => {
    used.push(scanner);
    return [];
  };
  const status = run([folder, ...choice], { root, scan, log: say, report: say });
  return { status, used, output: lines.join('\n') };
}

test('D-325: with no choice both scanners check the package', async (t) => {
  const { status, used, output } = await scannersUsed(t);

  assert.equal(status, 0, output);
  assert.deepEqual(used, ['betterleaks', 'gitleaks']);
});

test('D-325: betterleaks alone checks the package when it is asked for by name', async (t) => {
  const { status, used, output } = await scannersUsed(t, 'betterleaks');

  assert.equal(status, 0, output);
  assert.deepEqual(used, ['betterleaks']);
});

test('D-325: any other choice ends with 2, and nothing is scanned', async (t) => {
  for (const choice of [
    [''],
    ['gitleaks'],
    ['both'],
    ['BetterLeaks'],
    ['betterleaks '],
    ['betterleaks,gitleaks'],
    ['--betterleaks'],
    [undefined],
    ['betterleaks', 'gitleaks'],
    ['betterleaks', 'betterleaks'],
  ]) {
    const { status, used, output } = await scannersUsed(t, ...choice);

    assert.equal(status, 2, `${JSON.stringify(choice)}\n${output}`);
    assert.deepEqual(used, [], JSON.stringify(choice));
    assert.match(output, /could not run/);
  }
});

// The Windows deploy machine: the tools, with betterleaks and no gitleaks.
test('D-325: a machine with betterleaks only can check, when betterleaks is named', async (t) => {
  const { folder } = await makePackage(t);
  const copy = await mkdtemp(join(tmpdir(), 'olmcp-tools-'));
  t.after(() => rm(copy, { recursive: true, force: true }));
  await cp(toolsDir, join(copy, 'tools'), {
    recursive: true,
    filter: (source) => !basename(source).startsWith('gitleaks'),
  });
  await write(copy, 'OLMCP.Server/appsettings.json', settings);
  const start = (...args) =>
    spawnSync(process.execPath, [join(copy, 'tools', 'gates', 'package-content.mjs'), ...args], {
      encoding: 'utf8',
      timeout: 60_000,
    });

  const named = start(folder, 'betterleaks');
  const unnamed = start(folder);

  assert.equal(named.status, 0, named.stderr);
  assert.equal(unnamed.status, 2, unnamed.stderr);
  assert.match(unnamed.stderr, /tools\/get-tools\.sh gitleaks/);
});

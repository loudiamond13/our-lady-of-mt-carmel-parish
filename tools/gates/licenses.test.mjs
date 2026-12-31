import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { allowedLicenses, checkLicenses, licenseAllowed, run } from './licenses.mjs';
import { parseExceptions } from './package-age.mjs';

const sdk = 'Microsoft.VisualStudio.JavaScript.Sdk';
const sdkVersion = '1.0.6165494';
const lockName = 'olmcp.client/package-lock.json';
const esproj = 'olmcp.client/olmcp.client.esproj';
const workflow = '.github/workflows/ci.yml';

const exception = (system, name, version) => ({
  system,
  name,
  version,
  kind: 'license',
  reason: 'A made-up reason.',
  ruling: 'D-99',
});
const exceptions = [exception('npm', 'axe-core', '4.14.1'), exception('msbuild-sdk', sdk, sdkVersion)];
const npm = (name, license, version = '1.0.0') => ({ system: 'npm', name, version, license });
const failed = (packages) => checkLicenses({ packages, exceptions }).failures.map(({ name }) => name);

test('the allowed list holds exactly the six approved licenses', () => {
  assert.deepEqual(allowedLicenses, ['MIT', 'Apache-2.0', 'BSD-2-Clause', 'BSD-3-Clause', 'ISC', '0BSD']);
});

test('each allowed license passes in any letter case', () => {
  for (const id of allowedLicenses) {
    for (const text of [id, id.toLowerCase(), id.toUpperCase()]) {
      assert.ok(licenseAllowed(text), text);
    }
  }
});

test('other licenses fail', () => {
  for (const text of ['GPL-3.0-only', 'AGPL-3.0-only', 'SSPL-1.0', 'UNLICENSED', 'MPL-2.0', 'SEE LICENSE IN LICENSE']) {
    assert.ok(!licenseAllowed(text), text);
  }
});

test('BlueOak-1.0.0 fails', () => {
  assert.deepEqual(failed([npm('sample', 'BlueOak-1.0.0')]), ['sample']);
});

test('an empty or missing license fails', () => {
  const result = checkLicenses({
    packages: [npm('empty', ''), npm('missing', undefined), npm('old-shape', { type: 'MIT' })],
    exceptions,
  });

  assert.deepEqual(
    result.failures.map(({ name }) => name),
    ['empty', 'missing', 'old-shape'],
  );
  assert.match(result.failures[1].why, /no license/);
});

test('a choice of licenses passes when one is allowed, a combination only when all are', () => {
  for (const text of [
    'MIT OR GPL-3.0-only',
    '(GPL-3.0-only OR MIT)',
    'mit or gpl-3.0-only',
    'MIT AND ISC',
    '(MIT OR GPL-3.0-only) AND Apache-2.0',
    'GPL-3.0-only AND AGPL-3.0-only OR MIT',
  ]) {
    assert.ok(licenseAllowed(text), text);
  }
  for (const text of [
    'MIT AND GPL-3.0-only',
    '(MIT AND GPL-3.0-only)',
    'MIT OR ISC AND GPL-3.0-only AND',
    '(MIT OR GPL-3.0-only) AND SSPL-1.0',
    'Apache-2.0 WITH LLVM-exception',
    'MIT GPL-3.0-only',
    '(MIT',
    'MIT)',
    'MIT OR',
    'OR MIT',
    '()',
  ]) {
    assert.ok(!licenseAllowed(text), text);
  }
});

test('an exception covers one exact name and version', () => {
  assert.deepEqual(failed([npm('axe-core', 'MPL-2.0', '4.14.1')]), []);
  assert.deepEqual(failed([npm('axe-core', 'MPL-2.0', '4.14.0')]), ['axe-core']);
  assert.deepEqual(failed([npm('Axe-Core', 'MPL-2.0', '4.14.1')]), ['Axe-Core']);
});

test('each font is allowed at its one approved version only', async () => {
  const real = parseExceptions(await readFile(new URL('./package-exceptions.json', import.meta.url), 'utf8'));
  for (const font of ['@fontsource-variable/red-hat-display', '@fontsource-variable/red-hat-text']) {
    const failures = (version) => checkLicenses({ packages: [npm(font, 'OFL-1.1', version)], exceptions: real }).failures;

    assert.deepEqual(failures('5.3.1'), [], font);
    assert.equal(failures('5.3.2').length, 1, font);
    assert.equal(failures('5.3.0').length, 1, font);
  }
});

test('failures are sorted by name and version', () => {
  const result = checkLicenses({
    packages: [npm('b', ''), npm('a', '', '10.0.0'), npm('a', '', '9.0.0')],
    exceptions,
  });

  assert.deepEqual(
    result.failures.map(({ name, version }) => `${name} ${version}`),
    ['a 9.0.0', 'a 10.0.0', 'b 1.0.0'],
  );
});

const lock = (packages) =>
  JSON.stringify({ lockfileVersion: 3, packages: { '': { name: 'client', version: '0.0.0' }, ...packages } });
const esprojText = (value) => `<Project Sdk="${value}">\n  <PropertyGroup />\n</Project>\n`;
const csproj = (inside = '', projectSdk = 'Microsoft.NET.Sdk') =>
  `<Project Sdk="${projectSdk}">\n  <ItemGroup>${inside}</ItemGroup>\n</Project>\n`;
const workflowText = (command) =>
  `# The .esproj and OLMCP.slnx are never built here.\njobs:\n  server:\n    steps:\n      - run: ${command}\n`;

async function project(t, files = {}, { tracked = [] } = {}) {
  const root = await mkdtemp(join(tmpdir(), 'olmcp-licenses-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const all = {
    'tools/gates/package-exceptions.json': JSON.stringify(exceptions),
    'OLMCP.Server/OLMCP.Server.csproj': csproj('', 'Microsoft.NET.Sdk.Web'),
    'OLMCP.Server.Tests/OLMCP.Server.Tests.csproj': csproj(),
    [esproj]: esprojText(`${sdk}/${sdkVersion}`),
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

function gate(root, installed) {
  const output = [];
  const status = run({ root, installed, log: (text) => output.push(text), report: (text) => output.push(text) });
  return { status, output: output.join('\n') };
}

test('with no client lock file, on disk or in git, it says npm was not checked', async (t) => {
  const result = gate(await project(t));

  assert.equal(result.status, 0, result.output);
  assert.match(result.output, /npm was not checked/);
  assert.ok(result.output.includes(`${esproj}: ${sdk} ${sdkVersion} (D-99)`), result.output);
});

test('an untracked client lock file with a license that is not allowed fails', async (t) => {
  const root = await project(t, {
    [lockName]: lock({
      'node_modules/fine': { version: '1.0.0', license: 'MIT' },
      'node_modules/axe-core': { version: '4.14.1', license: 'MPL-2.0' },
      'node_modules/bad': { version: '2.0.0', license: 'GPL-3.0-only' },
    }),
  });

  const result = gate(root);

  assert.equal(result.status, 1, result.output);
  assert.match(result.output, /npm bad 2\.0\.0: license GPL-3\.0-only is not allowed/);
  assert.match(result.output, /exception: npm axe-core 4\.14\.1: MPL-2\.0 \(D-99\)/);
  assert.match(result.output, /checked 3 npm packages: 1 failed, 1 excepted/);
});

const lockedPackages = {
  'node_modules/fine': { version: '1.0.0', license: 'MIT' },
  'node_modules/fine/node_modules/@sample/inner': { version: '2.0.0', license: 'ISC' },
  'node_modules/alias': { name: 'sample-real', version: '3.0.0', license: 'MIT' },
  'node_modules/other-system': { version: '1.0.0', license: 'MIT', optional: true },
};
const installedPackages = {
  'node_modules/fine': { name: 'fine', version: '1.0.0', license: 'MIT' },
  'node_modules/fine/node_modules/@sample/inner': { name: '@sample/inner', version: '2.0.0', license: 'ISC' },
  'node_modules/alias': { name: 'sample-real', version: '3.0.0', license: 'MIT' },
};
const installed = (changes = {}) =>
  Object.fromEntries(
    Object.entries({ ...installedPackages, ...changes }).map(([path, content]) => [
      `olmcp.client/${path}/package.json`,
      content && JSON.stringify(content),
    ]),
  );

test('installed packages that match the lock file pass', async (t) => {
  const root = await project(t, { [lockName]: lock(lockedPackages), ...installed() });

  const result = gate(root, true);

  assert.equal(result.status, 0, result.output);
  assert.match(result.output, /compared 3 installed packages, 1 optional package not installed/);
});

test('an installed package that differs from the lock file fails', async (t) => {
  const fine = installedPackages['node_modules/fine'];
  for (const [content, why] of [
    [{ ...fine, license: 'GPL-3.0-only' }, /npm fine 1\.0\.0: .*license GPL-3\.0-only/],
    [{ ...fine, license: undefined }, /npm fine 1\.0\.0: .*no license/],
    [{ ...fine, license: { type: 'MIT' } }, /npm fine 1\.0\.0: /],
    [{ ...fine, version: '1.0.1' }, /npm fine 1\.0\.0: .*fine 1\.0\.1/],
    [{ ...fine, name: 'other' }, /npm fine 1\.0\.0: .*other 1\.0\.0/],
    [null, /npm fine 1\.0\.0: not installed/],
  ]) {
    const root = await project(t, { [lockName]: lock(lockedPackages), ...installed({ 'node_modules/fine': content }) });

    const result = gate(root, true);

    assert.equal(result.status, 1, result.output);
    assert.match(result.output, why);
  }
});

test('without an install it says so, and fails when the install is asked for', async (t) => {
  const root = await project(t, { [lockName]: lock(lockedPackages) });

  const plain = gate(root);
  const asked = gate(root, true);

  assert.equal(plain.status, 0, plain.output);
  assert.match(plain.output, /installed packages were not compared/);
  assert.equal(asked.status, 2, asked.output);
  assert.match(asked.output, /run npm ci first/);
});

test('a lock file with no packages exits 2', async (t) => {
  for (const content of [lock({}), '{}', 'not json']) {
    const result = gate(await project(t, { [lockName]: content }));

    assert.equal(result.status, 2, `${content} ${result.output}`);
    assert.match(result.output, /could not run/);
  }
});

test('a tracked client lock file that is missing exits 2', async (t) => {
  const root = await project(t, { [lockName]: lock({}) }, { tracked: [lockName] });
  await rm(join(root, lockName));

  const result = gate(root);

  assert.equal(result.status, 2, result.output);
  assert.match(result.output, /package-lock\.json is missing/);
});

test('D-60: the client project may use only the approved SDK at its exact version', async (t) => {
  for (const content of [
    esprojText(`${sdk}/1.0.6165495`),
    esprojText(sdk),
    esprojText(`${sdk.toLowerCase()}/${sdkVersion}`),
    esprojText(`${sdk}/${sdkVersion};Other.Sdk/1.0.0`),
    `<Project>\n  <PropertyGroup />\n</Project>\n`,
    `<Project Sdk="${sdk}/${sdkVersion}">\n  <Sdk Name="Other.Sdk" Version="1.0.0" />\n</Project>\n`,
    `<Project Sdk="${sdk}/${sdkVersion}">\n  <Import Sdk="Other.Sdk" Project="Sdk.props" />\n</Project>\n`,
  ]) {
    const result = gate(await project(t, { [esproj]: content }));

    assert.equal(result.status, 1, `${content} ${result.output}`);
    assert.match(result.output, /olmcp\.client\.esproj: /);
  }

  const unapproved = gate(await project(t, { 'tools/gates/package-exceptions.json': '[]' }));
  assert.equal(unapproved.status, 1, unapproved.output);

  const absent = gate(await project(t, { [esproj]: null }));
  assert.equal(absent.status, 0, absent.output);
});

test('D-60: a server project that uses the SDK or points at the client project fails', async (t) => {
  const reference = '<ProjectReference Include="..\\olmcp.client\\olmcp.client.esproj" />';
  for (const [name, content] of [
    ['OLMCP.Server/OLMCP.Server.csproj', csproj(reference)],
    ['OLMCP.Server.Tests/OLMCP.Server.Tests.csproj', csproj('', `${sdk}/${sdkVersion}`)],
    ['Other/Other.csproj', csproj(reference.toUpperCase())],
    ['Directory.Build.targets', `<Project>\n  <Import Sdk="${sdk}" Project="Sdk.targets" />\n</Project>\n`],
  ]) {
    const result = gate(await project(t, { [name]: content }));

    assert.equal(result.status, 1, `${name} ${result.output}`);
    assert.ok(result.output.includes(`${name}: `), result.output);
  }
});

test('D-60: a workflow that names the client project or the solution file fails', async (t) => {
  for (const command of [
    'dotnet build olmcp.client/olmcp.client.esproj',
    'dotnet restore OLMCP.slnx',
    'echo olmcp.slnx',
  ]) {
    const result = gate(await project(t, { [workflow]: workflowText(command) }));

    assert.equal(result.status, 1, `${command} ${result.output}`);
    assert.ok(result.output.includes(`${workflow}:5: `), result.output);
  }
});

test('D-60: a workflow command that would pick up the solution file fails', async (t) => {
  for (const command of [
    'dotnet build',
    'dotnet restore --locked-mode',
    'dotnet test --no-build -c Release',
    'dotnet publish -c Release',
    'msbuild /restore',
    'dotnet build -c Release && dotnet build OLMCP.Server/OLMCP.Server.csproj',
  ]) {
    const result = gate(await project(t, { [workflow]: workflowText(command) }));

    assert.equal(result.status, 1, `${command} ${result.output}`);
    assert.match(result.output, /name the \.csproj/);
  }
});

test('workflow commands that name a project, or build nothing, pass', async (t) => {
  const command = [
    'dotnet tool restore',
    'dotnet --info',
    'dotnet restore OLMCP.Server.Tests/OLMCP.Server.Tests.csproj --locked-mode',
    'dotnet test --project OLMCP.Server.Tests/OLMCP.Server.Tests.csproj --no-build',
  ].join(' && ');
  const root = await project(t, {
    [workflow]: workflowText(command),
    '.github/workflows/hygiene.yaml': workflowText('dotnet build \\\n          OLMCP.Server/OLMCP.Server.csproj'),
  });

  const result = gate(root);

  assert.equal(result.status, 0, result.output);
});

test('the command runs the check on the project it sits in', async (t) => {
  const root = await project(t, { [lockName]: lock({ 'node_modules/bad': { version: '1.0.0' } }) });
  for (const name of ['comments.mjs', 'licenses.mjs', 'package-age.mjs']) {
    await copyFile(fileURLToPath(new URL(name, import.meta.url)), join(root, 'tools/gates', name));
  }

  const result = spawnSync(process.execPath, [join(root, 'tools/gates/licenses.mjs')], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: 60_000,
  });

  assert.equal(result.status, 1, `${result.stdout}${result.stderr}`);
  assert.match(result.stderr, /npm bad 1\.0\.0: no license/);
});

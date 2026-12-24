// The tool's answers are samples in the shape that nuget-license 4.0.20 writes.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { overrideList, run, runTool } from './nuget-licenses.mjs';

const realExceptions = fileURLToPath(new URL('./package-exceptions.json', import.meta.url));
const exceptions = JSON.parse(readFileSync(realExceptions, 'utf8'));
const sni = 'Microsoft.Data.SqlClient.SNI.runtime';
const broker = 'Microsoft.Identity.Client.NativeInterop';
const projects = ['OLMCP.Server/OLMCP.Server.csproj', 'OLMCP.Server.Tests/OLMCP.Server.Tests.csproj'];

// The tool leaves ValidationErrors out when there are none.
const result = (id, version, license, origin = 0, changes = {}) => ({
  PackageId: id,
  PackageVersion: version,
  License: license,
  LicenseInformationOrigin: origin,
  ...changes,
});
const fine = [
  result('Sample.Package', '1.0.0', 'MIT'),
  result(sni, '6.0.3', 'LicenseRef-D-38', 4),
  result(broker, '0.20.6', 'LicenseRef-D-38', 4),
];
const unreadable = { ValidationErrors: [{ Error: 'Unable to determine license', Context: 'x.csproj' }] };

const lockOf = (results) =>
  JSON.stringify({
    version: 2,
    dependencies: {
      'net10.0': {
        ...Object.fromEntries(results.map((r) => [r.PackageId, { type: 'Direct', resolved: r.PackageVersion }])),
        'our.project': { type: 'Project' },
      },
    },
  });

async function project(t, locked = fine) {
  const root = await mkdtemp(join(tmpdir(), 'olmcp-nuget-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const files = {
    'tools/gates/package-exceptions.json': JSON.stringify(exceptions),
    'OLMCP.Server/packages.lock.json': lockOf(locked),
    'OLMCP.Server.Tests/packages.lock.json': lockOf(locked),
  };
  for (const [name, content] of Object.entries(files)) {
    await mkdir(dirname(join(root, name)), { recursive: true });
    await writeFile(join(root, name), content);
  }
  const made = spawnSync('git', ['-C', root, 'init', '--quiet'], { stdio: 'ignore', timeout: 60_000 });
  assert.equal(made.status, 0);
  return root;
}

function gate(root, answer = { status: 0, stdout: JSON.stringify(fine) }) {
  const calls = [];
  const output = [];
  const status = run({
    root,
    tool: (args) => {
      const after = (flag) => args[args.indexOf(flag) + 1];
      calls.push({
        args,
        allowed: JSON.parse(readFileSync(after('-a'), 'utf8')),
        overrides: JSON.parse(readFileSync(after('-override'), 'utf8')),
        files: [after('-a'), after('-override')],
      });
      return answer;
    },
    log: (text) => output.push(text),
    report: (text) => output.push(text),
  });
  return { status, output: output.join('\n'), calls };
}

test('the override list holds exactly the two D-38 packages with their versions', () => {
  assert.deepEqual(overrideList(exceptions), [
    { Id: sni, Version: '6.0.3', License: 'LicenseRef-D-38' },
    { Id: broker, Version: '0.20.6', License: 'LicenseRef-D-38' },
  ]);
});

test('both projects are checked with transitive packages and the shared lists', async (t) => {
  const run = gate(await project(t));

  assert.equal(run.status, 0, run.output);
  assert.deepEqual(
    run.calls.map(({ args }) => args[args.indexOf('-i') + 1]),
    projects,
  );
  for (const { args, allowed, overrides, files } of run.calls) {
    assert.ok(args.includes('-t'), args.join(' '));
    assert.equal(args[args.indexOf('-o') + 1], 'Json');
    assert.ok(!args.includes('-ignore') && !args.includes('--exclude-publish-false'), args.join(' '));
    assert.deepEqual(allowed, ['MIT', 'Apache-2.0', 'BSD-2-Clause', 'BSD-3-Clause', 'ISC', '0BSD', 'LicenseRef-D-38']);
    assert.deepEqual(overrides, overrideList(exceptions));
    assert.deepEqual(files.filter(existsSync), []);
  }
  for (const name of projects) assert.ok(run.output.includes(`${name}: 3 packages`), run.output);
  assert.ok(run.output.includes(`exception: nuget ${sni} 6.0.3 (D-38)`), run.output);
  assert.ok(run.output.includes(`exception: nuget ${broker} 0.20.6 (D-38)`), run.output);
});

test('a result with one error exits 1 and names the package, version and license', async (t) => {
  const bad = result('Sample.Bad', '2.0.0', 'GPL-3.0-only', 0, {
    ValidationErrors: [{ Error: 'License is not allowed', Context: 'x.csproj' }],
  });

  const run = gate(await project(t), { status: 2, stdout: JSON.stringify([...fine, bad]) });

  assert.equal(run.status, 1, run.output);
  assert.match(run.output, /nuget Sample\.Bad 2\.0\.0: license GPL-3\.0-only is not allowed/);
  assert.match(run.output, /1 failed/);
});

test('a license that is only a link or a file is shown with its link', async (t) => {
  const linked = result('Sample.Linked', '1.0.0', undefined, 2, {
    LicenseUrl: 'https://licenses.example.test/terms',
    ...unreadable,
  });

  const run = gate(await project(t), { status: 2, stdout: JSON.stringify([...fine, linked]) });

  assert.equal(run.status, 1, run.output);
  assert.match(run.output, /nuget Sample\.Linked 1\.0\.0: no license, link: https:\/\/licenses\.example\.test\/terms/);
});

test('a license that is not allowed fails even when the answer lists no error', async (t) => {
  for (const extra of [
    result('Sample.Bad', '1.0.0', 'GPL-3.0-only'),
    result('Sample.Bad', '1.0.0', undefined),
    result('Sample.Bad', '1.0.0', 'LicenseRef-D-38'),
    result('Sample.Bad', '1.0.0', 'LicenseRef-D-38', 4),
    result(sni, '6.0.4', 'LicenseRef-D-38', 4),
    result(sni, '6.0.3', 'LicenseRef-D-38', 0),
  ]) {
    const run = gate(await project(t), { status: 0, stdout: JSON.stringify([...fine, extra]) });

    assert.equal(run.status, 1, `${JSON.stringify(extra)} ${run.output}`);
  }
});

test('a result with no packages, or output that is not JSON, exits 2', async (t) => {
  for (const stdout of ['[]', '', 'Unhandled exception', '{}', '[{"License":"MIT"}]']) {
    const run = gate(await project(t), { status: 0, stdout });

    assert.equal(run.status, 2, `${stdout} ${run.output}`);
    assert.match(run.output, /could not run/);
  }
});

test('a tool that is missing or crashes exits 2', async (t) => {
  for (const answer of [
    { status: null, stdout: '', error: new Error('spawn ENOENT') },
    { status: 1, stdout: '' },
    { status: 134, stdout: JSON.stringify(fine) },
  ]) {
    const run = gate(await project(t), answer);

    assert.equal(run.status, 2, `${answer.status} ${run.output}`);
  }

  const missing = runTool(['--version'], { root: await project(t), command: 'olmcp-no-such-command' });
  assert.notEqual(missing.status, 0);
  assert.ok(missing.error);
});

test('a locked package that the tool did not look at exits 2', async (t) => {
  const root = await project(t, [...fine, result('Sample.Unseen', '1.0.0', 'MIT')]);

  const run = gate(root);

  assert.equal(run.status, 2, run.output);
  assert.match(run.output, /not checked: Sample\.Unseen 1\.0\.0/);
});

test('a missing lock file exits 2', async (t) => {
  const root = await project(t);
  await rm(join(root, 'OLMCP.Server/packages.lock.json'));

  const run = gate(root);

  assert.equal(run.status, 2, run.output);
  assert.match(run.output, /packages\.lock\.json is missing/);
});

test('a project file that is not on the list fails before the tool runs', async (t) => {
  const root = await project(t);
  await mkdir(join(root, 'Other'));
  await writeFile(join(root, 'Other/Other.csproj'), '<Project />');

  const { status, calls, output } = gate(root);

  assert.equal(status, 2);
  assert.match(String(output), /Other\/Other\.csproj is not on the list/);
  assert.equal(calls.length, 0);
});

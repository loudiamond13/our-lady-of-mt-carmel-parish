// The install script must work with what a machine of GitHub has. Its Windows machine has no unzip.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('get-tools.sh', import.meta.url));
const windows = process.platform === 'win32';
const platform = windows ? 'windows-x64' : 'linux-x64';
const fileOf = (name) => (windows ? `${name}.exe` : name);
const rowOf = (name) => new RegExp(`^${name} ${platform} \\S+ ([\\da-f]{64}) `, 'm');
const checksumOf = (name) => rowOf(name).exec(readFileSync(script, 'utf8'))?.[1] ?? 'no row in the script';

const run = (command, args, options = {}) =>
  spawnSync(command, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 60_000, ...options });

// The bash of Git, because "bash" alone can be another one on Windows.
function bash() {
  if (!windows) return 'bash';
  return resolve(run('git', ['--exec-path']).stdout.trim(), '../../../bin/bash.exe');
}

// A folder with a copy of the script, a made-up download and stand-ins for curl, sha256sum and unzip.
// The sha256sum stand-in gives the set answer for the download, and the truth about any other file.
function setUp(t, name, checksum = checksumOf(name)) {
  const root = mkdtempSync(join(tmpdir(), 'get-tools-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const stand = join(root, 'stand-ins');
  const copy = join(root, 'tools', 'get-tools.sh');
  const bin = join(root, 'tools', 'bin');
  mkdirSync(join(root, 'tools'));
  mkdirSync(stand);
  copyFileSync(script, copy);

  writeFileSync(join(root, fileOf(name)), 'made-up program');
  const packed = windows
    ? run(join(process.env.SystemRoot, 'System32', 'tar.exe'), ['-a', '-cf', 'archive.zip', fileOf(name)], { cwd: root })
    : run('tar', ['-czf', 'archive.zip', fileOf(name)], { cwd: root });
  assert.equal(packed.status, 0, packed.stderr);

  const add = (command, body) => {
    writeFileSync(join(stand, command), `#!/usr/bin/env bash\n${body}\n`);
    chmodSync(join(stand, command), 0o755);
  };
  const answer = (sum) => writeFileSync(join(root, 'answer'), `${sum}  archive\n`);
  answer(checksum);
  add('curl', 'echo >> downloads\nwhile [ "$1" != --output ]; do shift; done\ncp "$MADE_UP_ARCHIVE" "$2"');
  add('sha256sum', 'case "$1" in\n  */archive) echo >> checks; cat answer ;;\n  *) exec /usr/bin/sha256sum "$@" ;;\nesac');
  add('unzip', 'echo "unzip: command not found" >&2\nexit 127');

  const count = (file) => (existsSync(join(root, file)) ? readFileSync(join(root, file), 'utf8').split('\n').length - 1 : 0);
  return {
    installed: join(bin, fileOf(name)),
    note: join(bin, `${name}.note`),
    files: () => readdirSync(bin).sort(),
    downloads: () => count('downloads'),
    checks: () => count('checks'),
    answer,
    changeTable: (sum) =>
      writeFileSync(copy, readFileSync(copy, 'utf8').replace(rowOf(name), (row, old) => row.replace(old, sum))),
    install: () =>
      run(bash(), ['-c', `PATH="$(cd stand-ins && pwd):$PATH" bash tools/get-tools.sh ${name}`], {
        cwd: root,
        env: { ...process.env, MADE_UP_ARCHIVE: join(root, 'archive.zip').replaceAll('\\', '/') },
      }),
  };
}

function succeeds(install) {
  const result = install();
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}

test('it installs the scanner on a machine without unzip', (t) => {
  const { install, installed } = setUp(t, 'betterleaks');
  succeeds(install);
  assert.equal(readFileSync(installed, 'utf8'), 'made-up program');
});

test('it installs nothing when the checksum is wrong', (t) => {
  const { install, installed } = setUp(t, 'betterleaks', '0'.repeat(64));
  const result = install();
  assert.equal(result.status, 1);
  assert.match(result.stderr, /wrong SHA-256/);
  assert.ok(!existsSync(installed));
});

test('a scanner is downloaded and checked on each call, and leaves no note', (t) => {
  const { install, files, downloads, checks } = setUp(t, 'betterleaks');
  succeeds(install);
  succeeds(install);
  assert.equal(downloads(), 2);
  assert.equal(checks(), 2);
  assert.deepEqual(files(), [fileOf('betterleaks')]);
});

test('the table holds Mailpit 1.35.1 and no other version, with the checksums of D-416', () => {
  const rows = readFileSync(script, 'utf8')
    .split(/\r?\n/)
    .filter((line) => line.startsWith('mailpit '));
  const releases = 'axllent/mailpit/releases/download/v1.35.1';
  assert.deepEqual(rows, [
    `mailpit windows-x64 1.35.1 9d2c3cff5066130b4ec441a6d4e8bc53bc291ad9eaaab640ae120f912d708d27 ${releases}/mailpit-windows-amd64.zip`,
    `mailpit linux-x64 1.35.1 f4c0d62fcb32faa9747037990dc7667a255224055c9ed482511448fd85e94e20 ${releases}/mailpit-linux-amd64.tar.gz`,
  ]);
});

test('it installs the test inbox and its note, and nothing else', (t) => {
  const { install, installed, files } = setUp(t, 'mailpit');
  succeeds(install);
  assert.equal(readFileSync(installed, 'utf8'), 'made-up program');
  assert.deepEqual(files(), [fileOf('mailpit'), 'mailpit.note'].sort());
});

test('a second call for the test inbox downloads nothing', (t) => {
  const { install, downloads } = setUp(t, 'mailpit');
  succeeds(install);
  assert.match(succeeds(install), /^mailpit 1\.35\.1 is already in tools\/bin$/m);
  assert.equal(downloads(), 1);
});

for (const [what, damage] of [
  ['with one changed byte', ({ installed }) => writeFileSync(installed, 'made-up progrAm')],
  ['that was half written', ({ installed }) => writeFileSync(installed, 'made-up')],
  ['that is gone', ({ installed }) => rmSync(installed)],
  ['without its note', ({ note }) => rmSync(note)],
]) {
  test(`a test inbox ${what} is downloaded again`, (t) => {
    const inbox = setUp(t, 'mailpit');
    succeeds(inbox.install);
    damage(inbox);
    succeeds(inbox.install);
    assert.equal(inbox.downloads(), 2);
    assert.equal(readFileSync(inbox.installed, 'utf8'), 'made-up program');
  });
}

test('a new checksum in the table downloads the test inbox again', (t) => {
  const { install, downloads, answer, changeTable } = setUp(t, 'mailpit');
  succeeds(install);
  changeTable('1'.repeat(64));
  answer('1'.repeat(64));
  succeeds(install);
  assert.equal(downloads(), 2);
});

test('a wrong checksum leaves the older test inbox and its note as they were', (t) => {
  const { install, installed, note, changeTable } = setUp(t, 'mailpit');
  succeeds(install);
  const before = [readFileSync(installed, 'utf8'), readFileSync(note, 'utf8')];
  changeTable('1'.repeat(64));
  const result = install();
  assert.equal(result.status, 1);
  assert.match(result.stderr, /wrong SHA-256/);
  assert.deepEqual([readFileSync(installed, 'utf8'), readFileSync(note, 'utf8')], before);
});

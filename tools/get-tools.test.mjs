// The install script must work with what a machine of GitHub has. Its Windows machine has no unzip.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('get-tools.sh', import.meta.url));
const windows = process.platform === 'win32';
const program = windows ? 'betterleaks.exe' : 'betterleaks';

const run = (command, args, options = {}) =>
  spawnSync(command, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 60_000, ...options });

// The bash of Git, because "bash" alone can be another one on Windows.
function bash() {
  if (!windows) return 'bash';
  return resolve(run('git', ['--exec-path']).stdout.trim(), '../../../bin/bash.exe');
}

// A folder with a copy of the script, a made-up download and stand-ins for curl, sha256sum and unzip.
function setUp(t, checksum) {
  const root = mkdtempSync(join(tmpdir(), 'get-tools-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const stand = join(root, 'stand-ins');
  mkdirSync(join(root, 'tools'));
  mkdirSync(stand);
  copyFileSync(script, join(root, 'tools', 'get-tools.sh'));

  writeFileSync(join(root, program), 'made-up program');
  const packed = windows
    ? run(join(process.env.SystemRoot, 'System32', 'tar.exe'), ['-a', '-cf', 'archive.zip', program], { cwd: root })
    : run('tar', ['-czf', 'archive.zip', program], { cwd: root });
  assert.equal(packed.status, 0, packed.stderr);

  const add = (name, body) => {
    writeFileSync(join(stand, name), `#!/usr/bin/env bash\n${body}\n`);
    chmodSync(join(stand, name), 0o755);
  };
  add('curl', 'while [ "$1" != --output ]; do shift; done\ncp "$MADE_UP_ARCHIVE" "$2"');
  add('sha256sum', `echo "${checksum}  archive"`);
  add('unzip', 'echo "unzip: command not found" >&2\nexit 127');
  return {
    installed: join(root, 'tools', 'bin', program),
    install: () =>
      run(bash(), ['-c', 'PATH="$(cd stand-ins && pwd):$PATH" bash tools/get-tools.sh betterleaks'], {
        cwd: root,
        env: { ...process.env, MADE_UP_ARCHIVE: join(root, 'archive.zip').replaceAll('\\', '/') },
      }),
  };
}

const platform = windows ? 'windows-x64' : 'linux-x64';
const expected = new RegExp(`^betterleaks ${platform} \\S+ ([\\da-f]{64}) `, 'm').exec(readFileSync(script, 'utf8'))[1];

test('it installs the scanner on a machine without unzip', (t) => {
  const { install, installed } = setUp(t, expected);
  const result = install();
  assert.equal(result.status, 0, result.stderr);
  assert.equal(readFileSync(installed, 'utf8'), 'made-up program');
});

test('it installs nothing when the checksum is wrong', (t) => {
  const { install, installed } = setUp(t, '0'.repeat(64));
  const result = install();
  assert.equal(result.status, 1);
  assert.match(result.stderr, /wrong SHA-256/);
  assert.ok(!existsSync(installed));
});

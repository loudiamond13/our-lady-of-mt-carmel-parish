// Every sample is made up. The files are only ever written to a throwaway repo.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('./hidden-files.mjs', import.meta.url));
const zeros = '0'.repeat(40);
const utf16 = Buffer.from('\uFEFFsome words\r\n', 'utf16le');

async function makeRepo(t) {
  const base = await mkdtemp(join(tmpdir(), 'olmcp-hidden-'));
  t.after(() => rm(base, { recursive: true, force: true }));
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !/^(GIT_|BASE_SHA$|HEAD_SHA$)/i.test(key)),
  );
  Object.assign(env, { GIT_CONFIG_GLOBAL: join(base, '.git', 'none'), GIT_CONFIG_NOSYSTEM: '1' });
  const run = (command, args, extra = {}) => {
    const result = spawnSync(command, args, {
      cwd: base,
      env: { ...env, ...extra },
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 60_000,
    });
    return { status: result.status, output: `${result.stdout}${result.stderr}` };
  };
  const git = (...args) => {
    const result = run('git', args);
    assert.equal(result.status, 0, result.output);
    return result.output.trim();
  };
  git('init', '--quiet', '--initial-branch=trunk');
  git('config', 'user.name', 'Test User');
  git('config', 'user.email', 'test@example.test');
  git('config', 'core.autocrlf', 'false');
  const stage = async (name, content) => {
    await mkdir(dirname(join(base, name)), { recursive: true });
    await writeFile(join(base, name), content);
    git('add', '--', name);
  };
  const commit = async (name, content) => {
    await stage(name, content);
    git('commit', '--quiet', '-m', 'change');
    return git('rev-parse', 'HEAD');
  };
  return { git, stage, commit, check: (mode, extra) => run(process.execPath, [script, mode].filter(Boolean), extra) };
}

const refused = (result, name) => {
  assert.equal(result.status, 1, result.output);
  assert.ok(result.output.includes(`${JSON.stringify(name)}\n`), result.output);
};

test('a staged text file passes', async (t) => {
  const repo = await makeRepo(t);
  await repo.stage('a.txt', 'words\n');
  assert.equal(repo.check('--staged').status, 0);
});

test('a staged UTF-16 file is refused', async (t) => {
  const repo = await makeRepo(t);
  await repo.stage('a.txt', utf16);
  refused(repo.check('--staged'), 'a.txt');
});

test('a text file that a git setting marks as binary is refused', async (t) => {
  for (const setting of ['*.txt -diff\n', '*.txt binary\n']) {
    const repo = await makeRepo(t);
    await repo.stage('.gitattributes', setting);
    await repo.stage('a.txt', 'words\n');
    refused(repo.check('--staged'), 'a.txt');
  }
});

test('a UTF-16 file that a git setting marks as text is refused', async (t) => {
  const repo = await makeRepo(t);
  await repo.stage('.gitattributes', '*.txt diff\n');
  await repo.stage('a.txt', utf16);
  refused(repo.check('--staged'), 'a.txt');
});

test('images and fonts on the list pass, and other binary files do not', async (t) => {
  const repo = await makeRepo(t);
  for (const name of ['a.png', 'b.ico', 'c.woff2', 'D.PNG']) await repo.stage(name, Buffer.from('\0\0\0'));
  assert.equal(repo.check('--staged').status, 0);
  await repo.stage('png', Buffer.from('\0\0\0'));
  await repo.stage('a.png.zip', Buffer.from('\0\0\0'));
  const result = repo.check('--staged');
  refused(result, 'a.png.zip');
  refused(result, 'png');
});

test('a removed binary file does not count', async (t) => {
  const repo = await makeRepo(t);
  await repo.commit('a.bin', Buffer.from('\0'));
  repo.git('rm', '--quiet', 'a.bin');
  assert.equal(repo.check('--staged').status, 0);
});

test('history finds a file that was removed later', async (t) => {
  const repo = await makeRepo(t);
  await repo.commit('a.txt', utf16);
  await repo.commit('a.txt', 'words\n');
  refused(repo.check('--history'), 'a.txt');
});

test('history finds a file that a merge commit adds', async (t) => {
  const repo = await makeRepo(t);
  await repo.commit('a.txt', 'words\n');
  repo.git('checkout', '--quiet', '-b', 'side');
  await repo.commit('b.txt', 'words\n');
  repo.git('checkout', '--quiet', 'trunk');
  await repo.commit('c.txt', 'words\n');
  repo.git('merge', '--quiet', '--no-commit', '--no-ff', 'side');
  await repo.commit('d.txt', utf16);
  refused(repo.check('--history'), 'd.txt');
});

test('a range reads only its own commits', async (t) => {
  const repo = await makeRepo(t);
  const first = await repo.commit('a.txt', utf16);
  const second = await repo.commit('b.txt', 'words\n');
  const third = await repo.commit('c.txt', utf16);
  assert.equal(repo.check('--range', { BASE_SHA: first, HEAD_SHA: second }).status, 0);
  refused(repo.check('--range', { BASE_SHA: second, HEAD_SHA: third }), 'c.txt');
});

test('a first push has no base, so everything is read', async (t) => {
  const repo = await makeRepo(t);
  await repo.commit('a.txt', utf16);
  const head = await repo.commit('b.txt', 'words\n');
  refused(repo.check('--range', { BASE_SHA: zeros, HEAD_SHA: head }), 'a.txt');
});

test('a missing mode, bad ids or an unknown commit exit 2', async (t) => {
  const repo = await makeRepo(t);
  const head = await repo.commit('a.txt', 'words\n');
  assert.equal(repo.check('').status, 2);
  assert.equal(repo.check('--range').status, 2);
  assert.equal(repo.check('--range', { BASE_SHA: '--all', HEAD_SHA: head }).status, 2);
  assert.equal(repo.check('--range', { BASE_SHA: 'a'.repeat(40), HEAD_SHA: head }).status, 2);
});

const keyLine = 'a private key file does not belong in the repo: ';

test('a staged key file is refused by its name, also when it holds plain words', async (t) => {
  for (const name of ['Example.P12', 'keys/Example.P12', 'id_rsa', 'one/two/server.pem']) {
    const repo = await makeRepo(t);
    await repo.stage(name, 'made up words\n');

    const result = repo.check('--staged');

    refused(result, name);
    assert.ok(result.output.includes(`${keyLine}${JSON.stringify(name)}\n`), result.output);
    assert.ok(!result.output.includes('the scans cannot read'), result.output);
  }
});

test('a name that only looks like a key file passes', async (t) => {
  const repo = await makeRepo(t);
  for (const name of ['key.ts', 'keys.json', 'id_rsa.pub', 'monkey', 'example.pem.md']) {
    await repo.stage(name, 'made up words\n');
  }

  const result = repo.check('--staged');

  assert.equal(result.status, 0, result.output);
});

test('a range and the history name the commit of a key file', async (t) => {
  const repo = await makeRepo(t);
  const first = await repo.commit('a.txt', 'words\n');
  const second = await repo.commit('keys/example.ppk', 'made up words\n');
  repo.git('rm', '--quiet', 'keys/example.ppk');
  repo.git('commit', '--quiet', '-m', 'change');
  const third = repo.git('rev-parse', 'HEAD');
  const line = `${keyLine}commit ${second.slice(0, 7)} "keys/example.ppk"\n`;

  for (const result of [repo.check('--history'), repo.check('--range', { BASE_SHA: first, HEAD_SHA: third })]) {
    assert.equal(result.status, 1, result.output);
    assert.ok(result.output.includes(line), result.output);
  }
  assert.equal(repo.check('--range', { BASE_SHA: second, HEAD_SHA: third }).status, 0);
});

test('a commit that removes a key file passes', async (t) => {
  const repo = await makeRepo(t);
  await repo.commit('example.jks', 'made up words\n');
  repo.git('rm', '--quiet', 'example.jks');

  const result = repo.check('--staged');

  assert.equal(result.status, 0, result.output);
});

test('a key file name with a line break cannot start a line of its own', async (t) => {
  const repo = await makeRepo(t);
  await repo.stage('a.txt', 'words\n');
  const blob = repo.git('rev-parse', ':a.txt');
  const name = 'words\n::error::more words.pem';
  // Windows has no such file name, so it goes straight into the index.
  repo.git('config', 'core.protectNTFS', 'false');
  repo.git('update-index', '--add', '--cacheinfo', `100644,${blob},${name}`);

  const result = repo.check('--staged');

  refused(result, name);
  assert.doesNotMatch(result.output, /^::error/m);
});

test('a binary key file is named as a key file and as a file that cannot be read', async (t) => {
  const repo = await makeRepo(t);
  await repo.stage('example.pfx', Buffer.from('\0\0\0'));

  const result = repo.check('--staged');

  refused(result, 'example.pfx');
  assert.ok(result.output.includes(`${keyLine}"example.pfx"\n`), result.output);
  assert.ok(result.output.includes('the scans cannot read this file: "example.pfx"\n'), result.output);
});

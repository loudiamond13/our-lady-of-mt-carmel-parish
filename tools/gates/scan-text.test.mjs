// Runs the scan in throwaway repositories. Needs tools/bin/betterleaks.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { randomInt } from 'node:crypto';
import { cp, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('./scan-text.mjs', import.meta.url));
const toolsDir = fileURLToPath(new URL('..', import.meta.url));

async function makeRepo(t) {
  const base = await mkdtemp(join(tmpdir(), 'olmcp-scan-'));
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
  const write = async (name, content) => {
    await mkdir(dirname(join(base, name)), { recursive: true });
    await writeFile(join(base, name), content);
  };
  const stage = async (name, content) => {
    await write(name, content);
    git('add', '--force', '--', name);
  };
  const commit = async (name, content, message = 'change') => {
    await stage(name, content);
    git('commit', '--quiet', '-m', message);
    return git('rev-parse', 'HEAD');
  };
  return {
    git,
    write,
    stage,
    commit,
    check: (args, extra, path = script) => run(process.execPath, [path, ...args], extra),
  };
}

// Built at run time so that no secret-looking text is stored in this file.
function fakeSecret() {
  const pair = () => `${'bcdfghjkqz'[randomInt(10)]}${randomInt(10)}`;
  const value = Array.from({ length: 32 }, pair).join('');
  return { value, line: `${['api', 'key'].join('_')} = "${value}"\n` };
}

function refused(result, secret, name) {
  assert.equal(result.status, 1, result.output);
  assert.ok(result.output.includes(name), result.output);
  assert.ok(!result.output.includes(secret.value.slice(0, 12)), 'the value must not be printed');
}

for (const name of [
  'settings.txt',
  'olmcp.client/package-lock.json',
  'yarn.lock',
  'pnpm-lock.yaml',
  'go.sum',
  'favicon.svg',
  'photo.png',
  'font.woff2',
  'notes.pdf',
  'notes.doc',
  'jquery.min.js',
  'node_modules/thing/index.js',
]) {
  test(`a staged secret in ${name} is refused`, async (t) => {
    const repo = await makeRepo(t);
    const secret = fakeSecret();
    await repo.stage(name, secret.line);

    refused(repo.check(['--staged']), secret, name);
  });
}

// The scanners skip a file that starts like a document, a program or an archive.
for (const [what, start] of [
  ['a PDF', '%PDF-1.4\n'],
  ['an RTF document', '{\\rtf1\n'],
  ['a program', 'MZ\n'],
  ['a zip file', 'PK\x03\x04\n'],
  ['a tar file', `${'a'.repeat(257)}ustar\n`],
  ['a tar file, five characters early', `${'a'.repeat(252)}ustar\n`],
  ['a disk image', `${'a\n'.repeat(16384)}aCD001\n`],
]) {
  test(`a text that starts like ${what} is still scanned`, async (t) => {
    const repo = await makeRepo(t);
    const secret = fakeSecret();
    await repo.stage('notes.pdf', `${start}${secret.line}`);
    await repo.write('message', `${start}${secret.line}`);

    for (const scanner of ['betterleaks', 'gitleaks']) {
      refused(repo.check(['--staged', scanner]), secret, 'notes.pdf');
      refused(repo.check(['--message', 'message', scanner]), secret, 'commit message');
    }
  });
}

// The scanners read a long file in blocks, and can miss a secret that lies across a cut.
for (const [what, filler] of [
  ['one long line', 'ab '],
  ['many lines', 'a b\n'],
  ['wide characters', '\u4e00 '],
]) {
  test(`a secret is found at every place in a long text of ${what}`, async (t) => {
    const repo = await makeRepo(t);
    const size = Buffer.byteLength(filler);
    const places = [30_000, 40_000, 60_000, 85_000, 100_000].flatMap((cut) =>
      Array.from({ length: 21 }, (_, step) => cut - 200 + step * 20),
    );
    const names = places.map((place) => `at-${place}/package-lock.json`);
    const text = (length) => filler.repeat(Math.ceil(length / size));
    for (const [index, place] of places.entries()) {
      await repo.write(names[index], `${text(place)}${fakeSecret().line}${text(60_000)}`);
    }
    repo.git('add', '--all');

    for (const scanner of ['betterleaks', 'gitleaks']) {
      const { status, output } = repo.check(['--staged', scanner]);
      assert.equal(status, 1, output);
      assert.deepEqual(names.filter((name) => !output.includes(name)), [], scanner);
    }
  });
}

test('C# code that copies a setting passes, and a secret in C# code is refused', async (t) => {
  const repo = await makeRepo(t);
  const word = ['Pass', 'word'].join('');
  await repo.stage('Settings.cs', `            builder.${word} = ${word};\n`);
  const clean = repo.check(['--staged']);
  assert.equal(clean.status, 0, clean.output);

  const secret = fakeSecret();
  await repo.stage('node_modules/Other.cs', `var ${secret.line.trim()};\n`);
  refused(repo.check(['--staged']), secret, 'Other.cs');
});

test('a git setting that marks a file as binary does not hide a secret', async (t) => {
  const repo = await makeRepo(t);
  const secret = fakeSecret();
  await repo.stage('.gitattributes', '*.png -diff\n');
  await repo.stage('photo.png', secret.line);

  refused(repo.check(['--staged']), secret, 'photo.png');
});

test('an allow comment does not hide a secret', async (t) => {
  const repo = await makeRepo(t);
  const secret = fakeSecret();
  await repo.stage('yarn.lock', secret.line.replaceAll('\n', ' # betterleaks:allow gitleaks:allow\n'));

  refused(repo.check(['--staged']), secret, 'yarn.lock');
});

test('a setting in the environment cannot swap the scan rules', async (t) => {
  const noRules = 'title = "none"\n[[rules]]\nid = "never"\nregex = \'\'\'never-matches-anything\'\'\'\n';
  const repo = await makeRepo(t);
  const secret = fakeSecret();
  await repo.stage('yarn.lock', secret.line);

  refused(
    repo.check(['--staged'], { BETTERLEAKS_CONFIG_TOML: noRules, GITLEAKS_CONFIG_TOML: noRules }),
    secret,
    'yarn.lock',
  );
});

test('clean files, a removed secret and an empty change pass', async (t) => {
  const repo = await makeRepo(t);
  assert.equal(repo.check(['--staged']).status, 0);
  await repo.commit('yarn.lock', `words\n${fakeSecret().line}`);
  await repo.stage('yarn.lock', 'words\n');

  const result = repo.check(['--staged']);

  assert.equal(result.status, 0, result.output);
  assert.match(result.output, /no secrets found/);
});

test('a secret in a message file is refused, and a clean one passes', async (t) => {
  const repo = await makeRepo(t);
  const secret = fakeSecret();
  await repo.write('message', `title\n\n${secret.line}`);
  await repo.write('clean', 'title\n\nwords\n');

  refused(repo.check(['--message', 'message']), secret, 'commit message');
  assert.equal(repo.check(['--message', 'clean']).status, 0);
});

test('history finds a secret that was removed later, and one in a message', async (t) => {
  const repo = await makeRepo(t);
  const inFile = fakeSecret();
  const inMessage = fakeSecret();
  await repo.commit('yarn.lock', inFile.line);
  await repo.commit('yarn.lock', 'words\n', `title\n\n${inMessage.line}`);

  const result = repo.check(['--history']);

  refused(result, inFile, 'yarn.lock');
  refused(result, inMessage, 'message');
  assert.match(result.output, /secrets found: 2\b/);
});

test('a range reads only its own commits', async (t) => {
  const repo = await makeRepo(t);
  const inFile = fakeSecret();
  const inMessage = fakeSecret();
  const first = await repo.commit('yarn.lock', inFile.line);
  const second = await repo.commit('a.txt', 'words\n');
  const third = await repo.commit('b.txt', 'words\n', `title\n\n${inMessage.line}`);

  assert.equal(repo.check(['--range'], { BASE_SHA: first, HEAD_SHA: second }).status, 0);
  refused(repo.check(['--range'], { BASE_SHA: second, HEAD_SHA: third }), inMessage, 'message');
  refused(repo.check(['--range'], { BASE_SHA: '0'.repeat(40), HEAD_SHA: third }), inFile, 'yarn.lock');
});

test('a wrong mode, wrong ids, a missing file or an unknown scanner exit 2', async (t) => {
  const repo = await makeRepo(t);
  await repo.commit('a.txt', 'words\n');

  for (const args of [[], ['--all'], ['--range'], ['--message'], ['--message', 'none'], ['--staged', 'nothing']]) {
    assert.equal(repo.check(args).status, 2, args.join(' '));
  }
});

test('a missing scanner exits 2 and says how to get it', async (t) => {
  const copy = await mkdtemp(join(tmpdir(), 'olmcp-tools-'));
  t.after(() => rm(copy, { recursive: true, force: true }));
  await cp(toolsDir, copy, { recursive: true, filter: (source) => basename(source) !== 'bin' });
  const repo = await makeRepo(t);
  await repo.stage('a.txt', 'words\n');

  const result = repo.check(['--staged'], {}, join(copy, 'gates', 'scan-text.mjs'));

  assert.equal(result.status, 2, result.output);
  assert.match(result.output, /tools\/get-tools\.sh betterleaks/);
});

test('scan can be imported and finds a value in a folder', async (t) => {
  const { scan } = await import('./scan-text.mjs');
  const base = await mkdtemp(join(tmpdir(), 'olmcp-import-'));
  t.after(() => rm(base, { recursive: true, force: true }));
  const folder = join(base, 'texts');
  await mkdir(folder);
  await writeFile(join(folder, 'settings.txt'), fakeSecret().line);

  for (const scanner of ['betterleaks', 'gitleaks']) {
    const findings = scan(scanner, folder, join(base, `${scanner}.json`));
    assert.equal(findings.length, 1, scanner);
    assert.match(findings[0].File, /settings\.txt$/);
  }
});

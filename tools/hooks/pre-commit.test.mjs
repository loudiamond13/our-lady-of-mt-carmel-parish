// Runs the commit hook in throwaway repositories.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { randomInt } from 'node:crypto';
import { cp, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const hooksDir = dirname(fileURLToPath(import.meta.url));
const toolsDir = resolve(hooksDir, '..');
const word = 'zorblat';

async function makeRepo(t, { hooks = hooksDir, env: extra = {}, list = true } = {}) {
  const base = await mkdtemp(join(tmpdir(), 'olmcp-hook-'));
  t.after(() => rm(base, { recursive: true, force: true }));
  const dir = join(base, 'repo');
  const globalConfig = join(base, 'gitconfig');
  await mkdir(dir);
  await writeFile(globalConfig, '');

  // Keep the throwaway repo apart from this repo and from the PC's git settings.
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')));
  env.GIT_CONFIG_GLOBAL = globalConfig;
  env.GIT_CONFIG_NOSYSTEM = '1';
  Object.assign(env, extra);

  const git = (...args) => {
    const run = spawnSync('git', args, { cwd: dir, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 60_000 });
    return { status: run.status, output: `${run.stdout}${run.stderr}` };
  };
  git('init', '--quiet');
  git('config', 'user.name', 'Test User');
  git('config', 'user.email', 'test@example.test');
  git('config', 'core.hooksPath', hooks.replaceAll('\\', '/'));
  if (list) {
    const listPath = join(base, 'private-words.txt');
    await writeFile(listPath, `${word}\n`);
    git('config', 'olmcp.privateWords', listPath.replaceAll('\\', '/'));
  }

  return {
    git,
    write: (name, content) => writeFile(join(dir, name), content),
    async stage(name, content) {
      await writeFile(join(dir, name), content);
      assert.equal(git('add', '--', name).status, 0);
    },
    commit: (...args) => git('commit', '-m', 'test commit', ...args),
    commitSaying: (...lines) => git('commit', '--allow-empty', ...lines.flatMap((line) => ['-m', line])),
    commitCount: () => Number(git('rev-list', '--all', '--count').output.trim()),
  };
}

// Built at run time so that no secret-looking text is stored in this file.
function fakeSecret() {
  // A letter, then a digit, because the scanner skips a value that spells a word.
  const pair = () => `${'bcdfghjkqz'[randomInt(10)]}${randomInt(10)}`;
  const value = Array.from({ length: 32 }, pair).join('');
  return { value, line: `${['api', 'key'].join('_')} = "${value}"\n` };
}

test('a staged fake secret is refused and masked', async (t) => {
  const repo = await makeRepo(t);
  const secret = fakeSecret();
  await repo.stage('settings.txt', secret.line);

  const run = repo.commit();

  assert.notEqual(run.status, 0, 'the commit must be refused');
  assert.match(run.output, /settings\.txt/);
  assert.ok(!run.output.includes(secret.value.slice(0, 12)), 'the value must be masked');
  assert.equal(repo.commitCount(), 0);
});

test('two fake secrets on touching lines are both reported', async (t) => {
  const repo = await makeRepo(t);
  await repo.stage('settings.txt', fakeSecret().line + fakeSecret().line);

  const run = repo.commit();

  assert.notEqual(run.status, 0, 'the commit must be refused');
  assert.match(run.output, /leaks found: 2\b/);
  assert.match(run.output, /│\s*1\s*│/);
  assert.match(run.output, /│\s*2\s*│/);
});

for (const mark of ['betterleaks:allow', 'gitleaks:allow']) {
  test(`a ${mark} comment does not hide a secret`, async (t) => {
    const repo = await makeRepo(t);
    await repo.stage('settings.txt', fakeSecret().line.replaceAll('\n', ` # ${mark}\n`));

    const run = repo.commit();

    assert.notEqual(run.status, 0, 'the commit must be refused');
    assert.match(run.output, /leaks found/);
    assert.equal(repo.commitCount(), 0);
  });
}

for (const name of ['.betterleaksignore', '.gitleaksignore']) {
  test(`an untracked ${name} file stops the commit`, async (t) => {
    const repo = await makeRepo(t);
    await repo.write(name, '# nothing yet\n');
    await repo.stage('notes.txt', 'Sunday notes\n');

    const run = repo.commit();

    assert.notEqual(run.status, 0, 'the commit must be refused');
    assert.ok(run.output.includes(`${name} can hide a secret`), run.output);
    assert.equal(repo.commitCount(), 0);
  });
}

for (const [name, args] of [
  ['commit -a', ['-a']],
  ['commit of a named path', ['settings.txt']],
]) {
  test(`a secret that ${name} would add is refused`, async (t) => {
    const repo = await makeRepo(t);
    await repo.stage('settings.txt', 'Sunday notes\n');
    assert.equal(repo.commit().status, 0);
    await repo.write('settings.txt', fakeSecret().line);

    const run = repo.commit(...args);

    assert.notEqual(run.status, 0, 'the commit must be refused');
    assert.match(run.output, /leaks found/);
    assert.equal(repo.commitCount(), 1);
  });
}

test('a setting in the environment cannot swap the scan rules', async (t) => {
  const noRules = 'title = "none"\n[[rules]]\nid = "never"\nregex = \'\'\'never-matches-anything\'\'\'\n';
  const repo = await makeRepo(t, { env: { BETTERLEAKS_CONFIG_TOML: noRules, GITLEAKS_CONFIG_TOML: noRules } });
  await repo.stage('settings.txt', fakeSecret().line);

  const run = repo.commit();

  assert.notEqual(run.status, 0, 'the commit must be refused');
  assert.match(run.output, /leaks found/);
  assert.equal(repo.commitCount(), 0);
});

test('a clean staged file is committed through the same hook', async (t) => {
  const repo = await makeRepo(t);
  await repo.stage('notes.txt', 'Sunday notes\n');

  const run = repo.commit();

  assert.equal(run.status, 0, run.output);
  assert.match(run.output, /no leaks found/, 'the scan must have run');
  assert.equal(repo.commitCount(), 1);
});

test('an empty commit passes the hook', async (t) => {
  const repo = await makeRepo(t);

  const run = repo.commit('--allow-empty');

  assert.equal(run.status, 0, run.output);
});

test('a hook without the scanner refuses and says how to get it', async (t) => {
  const copy = await mkdtemp(join(tmpdir(), 'olmcp-tools-'));
  t.after(() => rm(copy, { recursive: true, force: true }));
  await cp(toolsDir, copy, { recursive: true, filter: (source) => basename(source) !== 'bin' });
  const repo = await makeRepo(t, { hooks: join(copy, 'hooks') });
  await repo.stage('notes.txt', 'Sunday notes\n');

  const run = repo.commit();

  assert.notEqual(run.status, 0, 'the commit must be refused');
  assert.match(run.output, /tools\/get-tools\.sh/);
  assert.equal(repo.commitCount(), 0);
});

test('a staged private word is refused and masked', async (t) => {
  const repo = await makeRepo(t);
  await repo.stage('notes.txt', `ask ${word}\n`);

  const run = repo.commit();

  assert.notEqual(run.status, 0, 'the commit must be refused');
  assert.match(run.output, /notes\.txt:1: private word/);
  assert.ok(!run.output.includes(word));
  assert.equal(repo.commitCount(), 0);
});

test('a private word that commit of a named path would add is refused', async (t) => {
  const repo = await makeRepo(t);
  await repo.stage('notes.txt', 'Sunday notes\n');
  assert.equal(repo.commit().status, 0);
  await repo.write('notes.txt', `ask ${word}\n`);

  const run = repo.commit('notes.txt');

  assert.notEqual(run.status, 0, 'the commit must be refused');
  assert.match(run.output, /notes\.txt:1: private word/);
  assert.equal(repo.commitCount(), 1);
});

test('a private word in the name of a new file is refused and masked', async (t) => {
  const repo = await makeRepo(t);
  await repo.stage(`${word}.txt`, 'Sunday notes\n');

  const run = repo.commit();

  assert.notEqual(run.status, 0, 'the commit must be refused');
  assert.match(run.output, /name:1: private word/);
  assert.ok(!run.output.includes(word), run.output);
  assert.equal(repo.commitCount(), 0);
});

test('a private word in the title or the text of the message is refused and masked', async (t) => {
  const repo = await makeRepo(t);

  for (const lines of [[`ask ${word}`], ['a clean title', `ask ${word}`]]) {
    const run = repo.commitSaying(...lines);

    assert.notEqual(run.status, 0, 'the commit must be refused');
    assert.match(run.output, /commit message:\d+: private word/);
    assert.ok(!run.output.includes(word), run.output);
  }
  assert.equal(repo.commitCount(), 0);
});

test('a secret in a file that the scanner skips by name is refused', async (t) => {
  const repo = await makeRepo(t);
  await repo.stage('package-lock.json', fakeSecret().line);

  const run = repo.commit();

  assert.notEqual(run.status, 0, 'the commit must be refused');
  assert.match(run.output, /"package-lock\.json"/);
  assert.equal(repo.commitCount(), 0);
});

test('a secret in the text of the message is refused and masked', async (t) => {
  const repo = await makeRepo(t);
  const secret = fakeSecret();

  const run = repo.commitSaying('a clean title', secret.line);

  assert.notEqual(run.status, 0, 'the commit must be refused');
  assert.match(run.output, /commit stopped: the secret scan of the message/);
  assert.ok(!run.output.includes(secret.value.slice(0, 12)), 'the value must be masked');
  assert.equal(repo.commitCount(), 0);
});

test('a hook without the word list setting refuses and says what to set', async (t) => {
  const repo = await makeRepo(t, { list: false });
  await repo.stage('notes.txt', 'Sunday notes\n');

  const run = repo.commit();

  assert.notEqual(run.status, 0, 'the commit must be refused');
  assert.match(run.output, /olmcp\.privateWords/);
  assert.equal(repo.commitCount(), 0);
});

for (const [name, breakCheck] of [
  ['missing', (path) => rm(path, { force: true })],
  ['broken', (path) => writeFile(path, 'this is not javascript(\n')],
]) {
  test(`a ${name} private details check stops the commit`, async (t) => {
    const copy = await mkdtemp(join(tmpdir(), 'olmcp-tools-'));
    t.after(() => rm(copy, { recursive: true, force: true }));
    await cp(toolsDir, copy, { recursive: true });
    await breakCheck(join(copy, 'gates', 'private-details.mjs'));
    const repo = await makeRepo(t, { hooks: join(copy, 'hooks') });
    await repo.stage('notes.txt', 'Sunday notes\n');

    const run = repo.commit();

    assert.notEqual(run.status, 0, 'the commit must be refused');
    assert.match(run.output, /commit stopped: the private details check/);
    assert.equal(repo.commitCount(), 0);
  });
}

test('a secret in a file that the scans cannot read is refused', async (t) => {
  for (const [settings, encoding] of [['*.txt -diff\n', 'utf8'], ['', 'utf16le']]) {
    const repo = await makeRepo(t);
    await repo.write('.gitattributes', settings);
    await repo.stage('settings.txt', Buffer.from(`\uFEFF${fakeSecret().line}`, encoding));

    const run = repo.commit();

    assert.notEqual(run.status, 0, `the commit must be refused: ${encoding}`);
    assert.match(run.output, /cannot read this file: "settings\.txt"/);
    assert.equal(repo.commitCount(), 0);
  }
});

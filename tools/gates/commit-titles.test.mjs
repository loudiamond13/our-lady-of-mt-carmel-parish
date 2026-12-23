import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { isConventional } from './commit-titles.mjs';

const script = fileURLToPath(new URL('./commit-titles.mjs', import.meta.url));
const zeros = '0'.repeat(40);

test('a Conventional Commit title passes', () => {
  for (const title of ['feat: x', 'fix(api): x', 'docs(01-04): x', 'feat!: x', 'refactor(web)!: x']) {
    assert.equal(isConventional(title), true, title);
  }
});

test('every allowed type passes', () => {
  for (const type of ['feat', 'fix', 'docs', 'test', 'refactor', 'perf', 'build', 'ci', 'chore', 'style', 'revert']) {
    assert.equal(isConventional(`${type}: x`), true, type);
  }
});

test('any other title fails', () => {
  for (const title of [
    'Update stuff',
    'feat x',
    'feat:',
    'feat: ',
    'feat:x',
    '',
    ' feat: x',
    'Feat: x',
    'feature: x',
    'feat(): x',
    'feat: x\nUpdate stuff',
  ]) {
    assert.equal(isConventional(title), false, JSON.stringify(title));
  }
});

async function makeRepo(t) {
  const base = await mkdtemp(join(tmpdir(), 'olmcp-titles-'));
  t.after(() => rm(base, { recursive: true, force: true }));
  const globalConfig = join(base, 'gitconfig');
  await writeFile(globalConfig, '');

  const clean = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !/^(GIT_|PR_TITLE$|BASE_SHA$|HEAD_SHA$)/i.test(key)),
  );
  clean.GIT_CONFIG_GLOBAL = globalConfig;
  clean.GIT_CONFIG_NOSYSTEM = '1';

  const run = (command, args, env = {}) => {
    const result = spawnSync(command, args, {
      cwd: base,
      env: { ...clean, ...env },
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

  return {
    dir: base,
    commit(message) {
      git('commit', '--quiet', '--allow-empty', '-m', message);
      return git('rev-parse', 'HEAD');
    },
    merge(message) {
      git('checkout', '--quiet', '-b', 'side', 'HEAD~1');
      git('commit', '--quiet', '--allow-empty', '-m', 'fix: side');
      git('checkout', '--quiet', 'trunk');
      git('merge', '--quiet', '--no-ff', '-m', message, 'side');
      return git('rev-parse', 'HEAD');
    },
    check: (env) => run(process.execPath, [script], env),
  };
}

test('commits after the base are checked and the ones before it are not', async (t) => {
  const repo = await makeRepo(t);
  const base = repo.commit('Update stuff');
  const head = repo.commit('feat: x');

  const run = repo.check({ BASE_SHA: base, HEAD_SHA: head });

  assert.equal(run.status, 0, run.output);
  assert.match(run.output, /1 commit title/);
});

test('a bad commit title in the range fails and is named', async (t) => {
  const repo = await makeRepo(t);
  const base = repo.commit('feat: one');
  repo.commit('Update stuff');
  const head = repo.commit('fix: two');

  const run = repo.check({ BASE_SHA: base, HEAD_SHA: head });

  assert.equal(run.status, 1, run.output);
  assert.match(run.output, /Update stuff/);
  assert.match(run.output, /Conventional Commit/);
});

test('the title of a merge commit is not checked', async (t) => {
  const repo = await makeRepo(t);
  const base = repo.commit('feat: one');
  repo.commit('feat: two');
  const head = repo.merge("Merge branch 'side' into trunk");

  const run = repo.check({ BASE_SHA: base, HEAD_SHA: head });

  assert.equal(run.status, 0, run.output);
  assert.match(run.output, /2 commit titles/);
});

test('a bad title that a merge brings in still fails', async (t) => {
  const repo = await makeRepo(t);
  const base = repo.commit('feat: one');
  repo.commit('Update stuff');
  const head = repo.merge("Merge branch 'side' into trunk");

  const run = repo.check({ BASE_SHA: base, HEAD_SHA: head });

  assert.equal(run.status, 1, run.output);
  assert.match(run.output, /Update stuff/);
  assert.doesNotMatch(run.output, /Merge branch/);
});

test('a base of all zeros checks every commit up to the head', async (t) => {
  const repo = await makeRepo(t);
  repo.commit('First commit');
  const head = repo.commit('feat: x');

  const run = repo.check({ BASE_SHA: zeros, HEAD_SHA: head });

  assert.equal(run.status, 1, run.output);
  assert.match(run.output, /First commit/);
});

test('a pull request title is checked as well as the commits', async (t) => {
  const repo = await makeRepo(t);
  const head = repo.commit('feat: x');
  const range = { BASE_SHA: zeros, HEAD_SHA: head };

  assert.equal(repo.check({ ...range, PR_TITLE: 'fix: y' }).status, 0);

  const bad = repo.check({ ...range, PR_TITLE: 'Update stuff' });
  assert.equal(bad.status, 1, bad.output);
  assert.match(bad.output, /pull request title.*Update stuff/);
});

test('an empty pull request title fails', async (t) => {
  const repo = await makeRepo(t);
  const head = repo.commit('feat: x');

  const run = repo.check({ BASE_SHA: zeros, HEAD_SHA: head, PR_TITLE: '' });

  assert.equal(run.status, 1, run.output);
});

test('shell text in a title is compared and never run', async (t) => {
  const repo = await makeRepo(t);
  const shellText = '"$(git init made-a)" `git init made-b` \'; git init made-c; \' $HOME';
  const head = repo.commit(`feat: ${shellText}`);
  const range = { BASE_SHA: zeros, HEAD_SHA: head };

  const good = repo.check({ ...range, PR_TITLE: `fix: ${shellText}` });
  const bad = repo.check({ ...range, PR_TITLE: shellText });

  assert.equal(good.status, 0, good.output);
  assert.equal(bad.status, 1, bad.output);
  for (const name of ['made-a', 'made-b', 'made-c']) {
    assert.equal(existsSync(join(repo.dir, name)), false, name);
  }
});

test('a title cannot start its own line in the output', async (t) => {
  const repo = await makeRepo(t);
  const head = repo.commit('feat: x');

  const run = repo.check({ BASE_SHA: zeros, HEAD_SHA: head, PR_TITLE: 'x\n::add-mask::y' });

  assert.equal(run.status, 1, run.output);
  assert.doesNotMatch(run.output, /^\s*::/m);
});

test('a commit id that is not a commit id is refused', async (t) => {
  const repo = await makeRepo(t);
  const head = repo.commit('feat: x');

  for (const env of [
    { BASE_SHA: '--output=made-by-option', HEAD_SHA: head },
    { BASE_SHA: zeros, HEAD_SHA: '--output=made-by-option' },
    { BASE_SHA: head, HEAD_SHA: 'trunk' },
  ]) {
    const run = repo.check(env);
    assert.equal(run.status, 2, run.output);
  }
  assert.equal(existsSync(join(repo.dir, 'made-by-option')), false);
});

test('a missing commit id stops the check', async (t) => {
  const repo = await makeRepo(t);
  const head = repo.commit('feat: x');

  for (const env of [{}, { BASE_SHA: head }, { HEAD_SHA: head }, { PR_TITLE: 'feat: x' }]) {
    const run = repo.check(env);
    assert.equal(run.status, 2, JSON.stringify(env));
    assert.match(run.output, /BASE_SHA and HEAD_SHA/);
  }
});

test('a commit that git cannot find stops the check', async (t) => {
  const repo = await makeRepo(t);
  const head = repo.commit('feat: x');

  const run = repo.check({ BASE_SHA: 'a'.repeat(40), HEAD_SHA: head });

  assert.equal(run.status, 2, run.output);
  assert.match(run.output, /could not run/);
});

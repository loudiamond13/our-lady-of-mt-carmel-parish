import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { changedFiles, modeOf, run } from './ci-mode.mjs';

const script = fileURLToPath(new URL('./ci-mode.mjs', import.meta.url));

const pull = (files, draft = false) => modeOf({ event: 'pull_request', draft, files });

test('a push or a weekly run, by timer or by hand, is full, whatever the files are', () => {
  for (const event of ['push', 'schedule', 'workflow_dispatch']) {
    for (const draft of [true, false]) {
      for (const files of [['a.md'], ['b.cs'], [], null]) {
        assert.equal(modeOf({ event, draft, files }), 'full', JSON.stringify({ event, draft, files }));
      }
    }
  }
});

test('a draft stays a draft, also when it changes only .md files', () => {
  for (const files of [['a.md'], ['b.cs'], [], null]) {
    assert.equal(pull(files, true), 'draft', JSON.stringify(files));
  }
});

test('a pull request that changes only .md files is docs', () => {
  assert.equal(pull(['a.md', 'docs/b.md']), 'docs');
});

test('only the ending .md in small letters counts', () => {
  assert.equal(pull(['a.md', 'docs/B.MD']), 'full');
});

test('any other list of files is full', () => {
  for (const files of [['a.md', 'b.cs'], [], null, ['notes.md.js']]) {
    assert.equal(pull(files), 'full', JSON.stringify(files));
  }
});

// A git that answers the diff with this list.
const listing = (list) => (...args) => (args.includes('diff') ? list : '');

test('a list that does not end in NUL is not used', () => {
  assert.equal(changedFiles('.', listing('a.md\0b.md')), null);
  assert.deepEqual(changedFiles('.', listing('a.md\0b.md\0')), ['a.md', 'b.md']);
  assert.deepEqual(changedFiles('.', listing('')), []);
});

async function makeRepo(t) {
  const base = await mkdtemp(join(tmpdir(), 'olmcp-mode-'));
  t.after(() => rm(base, { recursive: true, force: true }));
  const dir = join(base, 'repo');
  const output = join(base, 'output');
  const globalConfig = join(base, 'gitconfig');
  await mkdir(dir);
  await writeFile(globalConfig, '');

  const clean = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !/^(GIT_|GITHUB_|DRAFT$)/i.test(key)),
  );
  clean.GIT_CONFIG_GLOBAL = globalConfig;
  clean.GIT_CONFIG_NOSYSTEM = '1';

  const git = (args, input) => {
    const user = ['-c', 'user.name=Test User', '-c', 'user.email=test@example.test'];
    const result = spawnSync('git', [...user, ...args], { cwd: dir, env: clean, input, encoding: 'utf8', timeout: 60_000 });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout.trim();
  };
  git(['init', '--quiet', '--initial-branch=trunk']);

  const write = async (files) => {
    for (const [name, text] of Object.entries(files)) {
      await mkdir(dirname(join(dir, name)), { recursive: true });
      await writeFile(join(dir, name), text);
    }
  };
  const commit = async (files = {}) => {
    await write(files);
    git(['add', '--all']);
    git(['commit', '--quiet', '--allow-empty', '-m', 'test: x']);
  };

  // As GitHub does it: HEAD merges the pull request (HEAD^2) into the base branch (HEAD^1).
  const merge = () => {
    git(['checkout', '--quiet', 'trunk']);
    git(['merge', '--quiet', '--no-ff', '-m', 'test: merge', 'side']);
  };
  const pullRequest = async (before, change) => {
    await commit(before);
    git(['checkout', '--quiet', '-b', 'side']);
    await change();
    await commit();
    merge();
  };

  // Builds trees by hand, so that a name can hold what the file system refuses.
  const blob = (text) => git(['hash-object', '-w', '--stdin'], text);
  const tree = (entries) =>
    git(['mktree', '-z', '--missing'], entries.map(([mode, type, id, name]) => `${mode} ${type} ${id}\t${name}\0`).join(''));
  const plumbedPullRequest = (before, after) => {
    const first = git(['commit-tree', tree(before), '-m', 'test: base']);
    const second = git(['commit-tree', tree(after), '-p', first, '-m', 'test: side']);
    const head = git(['commit-tree', tree(after), '-p', first, '-p', second, '-m', 'test: merge']);
    git(['update-ref', 'refs/heads/trunk', head]);
  };

  const check = (env, cwd = dir) => {
    const result = spawnSync(process.execPath, [script], {
      cwd,
      env: { ...clean, GITHUB_OUTPUT: output, ...env },
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 60_000,
    });
    return {
      status: result.status,
      output: `${result.stdout}${result.stderr}`,
      written: existsSync(output) ? readFileSync(output, 'utf8') : '',
    };
  };

  return { base, dir, output, clean, git, write, commit, merge, pullRequest, blob, tree, plumbedPullRequest, check };
}

const ready = { GITHUB_EVENT_NAME: 'pull_request', DRAFT: 'false' };

// The script adds to the output file, so each repo here is checked once.
function expectMode(result, mode) {
  assert.equal(result.status, 0, result.output);
  assert.equal(result.written, `mode=${mode}\n`);
}

test('a pull request that changes only .md files writes docs, without the file names', async (t) => {
  const repo = await makeRepo(t);
  await repo.pullRequest({ 'keep.cs': 'x' }, () => repo.write({ 'alpha.md': 'a', 'docs/beta.md': 'b' }));

  const result = repo.check(ready);

  expectMode(result, 'docs');
  assert.match(result.output, /mode docs, 2 changed files/);
  assert.doesNotMatch(result.output, /alpha|beta/);
});

test('code beside .md files writes full', async (t) => {
  const repo = await makeRepo(t);
  await repo.pullRequest({}, () => repo.write({ 'a.md': 'a', 'b.cs': 'b' }));

  expectMode(repo.check(ready), 'full');
});

test('a draft writes draft', async (t) => {
  const repo = await makeRepo(t);
  await repo.pullRequest({}, () => repo.write({ 'a.md': 'a' }));

  expectMode(repo.check({ ...ready, DRAFT: 'true' }), 'draft');
});

test('a file renamed from .cs to .md is not docs', async (t) => {
  const repo = await makeRepo(t);
  await repo.pullRequest({ 'x.cs': 'the same text before and after\n' }, async () => repo.git(['mv', 'x.cs', 'x.md']));

  const result = repo.check(ready);

  expectMode(result, 'full');
  assert.match(result.output, /2 changed files/);
});

test('a deleted .cs file is not docs', async (t) => {
  const repo = await makeRepo(t);
  await repo.pullRequest({ 'x.cs': 'x', 'a.md': 'a' }, async () => {
    repo.git(['rm', '--quiet', 'x.cs']);
    await repo.write({ 'a.md': 'changed' });
  });

  expectMode(repo.check(ready), 'full');
});

test('what the base branch gained meanwhile is not part of the pull request', async (t) => {
  const repo = await makeRepo(t);
  await repo.commit({ 'a.md': 'a' });
  repo.git(['checkout', '--quiet', '-b', 'side']);
  await repo.commit({ 'a.md': 'changed' });
  repo.git(['checkout', '--quiet', 'trunk']);
  await repo.commit({ 'later.cs': 'x' });
  repo.merge();

  expectMode(repo.check(ready), 'docs');
});

test('a quote or a line break in a .md file name does not confuse the list', async (t) => {
  const repo = await makeRepo(t);
  const text = repo.blob('x');
  repo.plumbedPullRequest(
    [],
    [
      ['100644', 'blob', text, 'say "hi".md'],
      ['100644', 'blob', text, 'two\nlines.md'],
    ],
  );

  const result = repo.check(ready);

  expectMode(result, 'docs');
  assert.match(result.output, /2 changed files/);
});

test('a line break does not hide the ending of a name', async (t) => {
  const repo = await makeRepo(t);
  repo.plumbedPullRequest([], [['100644', 'blob', repo.blob('x'), 'a.md\nb.cs']]);

  const result = repo.check(ready);

  expectMode(result, 'full');
  assert.match(result.output, /1 changed file\b/);
});

test('a submodule that git is told to ignore still counts', async (t) => {
  const repo = await makeRepo(t);
  const settings = '[submodule "lib"]\n\tpath = lib\n\turl = ./lib\n\tignore = all\n';
  const files = (pin, note) => [
    ['100644', 'blob', repo.blob(settings), '.gitmodules'],
    ['100644', 'blob', repo.blob(note), 'a.md'],
    ['160000', 'commit', pin, 'lib'],
  ];
  repo.plumbedPullRequest(files('1'.repeat(40), 'a'), files('2'.repeat(40), 'changed'));
  await repo.write({ '.gitmodules': settings });
  repo.git(['read-tree', 'HEAD']);

  expectMode(repo.check(ready), 'full');
});

test('a pull request that changes no file is full', async (t) => {
  const repo = await makeRepo(t);
  await repo.pullRequest({ 'a.md': 'a' }, async () => {});

  const result = repo.check(ready);

  expectMode(result, 'full');
  assert.match(result.output, /0 changed files/);
});

test('a pull request whose HEAD has no second parent is full', async (t) => {
  const repo = await makeRepo(t);
  await repo.commit({ 'a.md': 'a' });
  await repo.commit({ 'a.md': 'changed' });

  const result = repo.check(ready);

  expectMode(result, 'full');
  assert.match(result.output, /could not be listed/);
});

test('a push needs no DRAFT and no repo', async (t) => {
  const repo = await makeRepo(t);
  const logged = [];

  const code = run({
    env: { GITHUB_EVENT_NAME: 'push', GITHUB_OUTPUT: repo.output, DRAFT: '' },
    root: repo.base,
    log: (line) => logged.push(line),
    report: (line) => assert.fail(line),
  });

  assert.equal(code, 0);
  assert.equal(readFileSync(repo.output, 'utf8'), 'mode=full\n');
  assert.deepEqual(logged, ['mode full']);
});

test('a missing event name or output file stops with 2', async (t) => {
  const repo = await makeRepo(t);
  await repo.pullRequest({}, () => repo.write({ 'a.md': 'a' }));

  for (const [name, env] of [
    ['GITHUB_EVENT_NAME', { DRAFT: 'false' }],
    ['GITHUB_EVENT_NAME', { ...ready, GITHUB_EVENT_NAME: '' }],
    ['GITHUB_OUTPUT', { ...ready, GITHUB_OUTPUT: undefined }],
    ['GITHUB_OUTPUT', { ...ready, GITHUB_OUTPUT: '' }],
  ]) {
    const result = repo.check(env);
    assert.equal(result.status, 2, result.output);
    assert.ok(result.output.includes(name), result.output);
    assert.equal(result.written, '');
  }
});

test('a pull request without a clear draft state stops with 2', async (t) => {
  const repo = await makeRepo(t);
  await repo.pullRequest({}, () => repo.write({ 'a.md': 'a' }));

  for (const DRAFT of [undefined, '', 'True', 'yes', '0']) {
    const result = repo.check({ ...ready, DRAFT });
    assert.equal(result.status, 2, `${DRAFT} ${result.output}`);
    assert.match(result.output, /DRAFT/);
    assert.equal(result.written, '');
  }
});

test('git that fails to run stops with 2', async (t) => {
  const repo = await makeRepo(t);
  await repo.pullRequest({}, () => repo.write({ 'a.md': 'a' }));
  const withoutPath = Object.fromEntries(Object.keys(repo.clean).filter((key) => /^path$/i.test(key)).map((key) => [key, undefined]));

  for (const result of [
    // Not a repo.
    repo.check(ready, repo.base),
    // No git to find.
    repo.check({ ...ready, ...withoutPath, PATH: repo.base }),
  ]) {
    assert.equal(result.status, 2, result.output);
    assert.match(result.output, /could not be decided/);
    assert.equal(result.written, '');
  }
});

// Every sample that must be found is joined at run time, so this file passes its own check.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { findPrivateDetails } from './private-details.mjs';

const script = fileURLToPath(new URL('./private-details.mjs', import.meta.url));
const word = 'zorblat';

const find = (text, words = [word]) => findPrivateDetails([{ file: 'a.txt', line: 1, text }], words);
const kinds = (text) => find(text).map((finding) => finding.kind);

const userPath = (slash) => ['C:', 'Users', 'jdoe', 'notes.txt'].join(slash);
const email = (name, domain) => [name, domain].join('@');
const localDb = (slashes) => ['(localdb)', 'Inst1'].join(slashes);
const setting = (key, value) => [key, value].join('=');

test('a local user path is found in either slash style', () => {
  for (const text of [userPath('/'), userPath('\\'), userPath('\\\\'), ['', 'c', 'Users', 'jdoe'].join('/')]) {
    assert.deepEqual(kinds(`see ${text}`), ['local user path'], text);
  }
});

test('a made-up user name in angle brackets and a web route are allowed', () => {
  for (const text of ['C:/Users/<name>/notes.txt', 'C:\\Users\\<name>', 'GET /api/v1/users/5']) {
    assert.deepEqual(kinds(text), [], text);
  }
});

test('a LocalDB address with a real instance name is found', () => {
  for (const text of [localDb('\\'), localDb('\\\\')]) {
    assert.deepEqual(kinds(`open ${text}`), ['LocalDB instance'], text);
  }
});

test('a LocalDB name held in a variable is allowed', () => {
  for (const text of ['(localdb)\\$instance', '(localdb)\\\\$env:OLMCP_DB']) {
    assert.deepEqual(kinds(text), [], text);
  }
});

test('an email address is found', () => {
  for (const text of [
    email('someone', 'mail.invalid'),
    email('someone', 'anthropic.com'),
    email('someone', 'github.com'),
    email('someone', 'notexample.com'),
    email('someone', 'example.com.invalid'),
  ]) {
    assert.deepEqual(kinds(`write to ${text}.`), ['email address'], text);
  }
});

test('public and reserved email addresses are allowed', () => {
  for (const text of [
    '12345+someone@users.noreply.github.com',
    'Co-Authored-By: Someone <noreply@anthropic.com>',
    'GitHub <noreply@github.com>',
    'git@github.com:owner/repo.git',
    'staff@example.com',
    'staff@mail.example.org',
    'test@example.test',
    'uses: actions/checkout@v7.0.1 and vite@8.4.1',
  ]) {
    assert.deepEqual(kinds(text), [], text);
  }
});

test('the public support address of GitHub is allowed, in any letter case', () => {
  const address = email('support', 'github.com');
  for (const text of [
    address,
    email('Support', 'GitHub.com'),
    email('SUPPORT', 'GITHUB.COM'),
    `Signed-off-by: dependabot[bot] <${address}>`,
  ]) {
    assert.deepEqual(kinds(text), [], text);
  }
});

test('only the exact support address of GitHub is allowed', () => {
  for (const address of [
    email('sales', 'github.com'),
    email('supports', 'github.com'),
    email('xsupport', 'github.com'),
    email('tech.support', 'github.com'),
    email('our-support', 'github.com'),
    email('jdoe+support', 'github.com'),
    email('support', 'mail.github.com'),
    email('support', 'notgithub.com'),
    email('support', 'github.com.invalid'),
    email('support', 'github.community'),
  ]) {
    assert.deepEqual(kinds(address), ['email address'], address);
  }
});

test('only the exact no-reply address of GitHub is allowed', () => {
  for (const address of [email('xnoreply', 'github.com'), email('noreply', 'mail.github.com')]) {
    assert.deepEqual(kinds(address), ['email address'], address);
  }
});

test('a connection string with a server is found', () => {
  for (const text of [
    `${setting('Server', 'db01')};Database=parish`,
    `"Default": "${setting('Data Source', 'db01')};Integrated Security=True"`,
    `${setting('Server ', ' db01')} ; Initial Catalog = parish`,
    setting('Server', 'db01'),
  ]) {
    assert.deepEqual(kinds(text), ['connection string'], text);
  }
});

test('the other names for a server in a connection string are found', () => {
  for (const key of ['Address', 'Addr', 'Network Address']) {
    for (const text of [
      `${setting(key, 'db01')};Database=parish`,
      `Initial Catalog=parish;${setting(`${key} `, ' db01')}`,
    ]) {
      assert.deepEqual(kinds(text), ['connection string'], text);
    }
  }
  for (const text of [
    'Address=127.0.0.1;Database=parish',
    'Addr=$server;Database=parish',
    '<Field address="Main Street" />',
  ]) {
    assert.deepEqual(kinds(text), [], text);
  }
});

test('a connection string to 127.0.0.1 and ordinary server code are allowed', () => {
  for (const text of [
    'Server=127.0.0.1;Database=parish',
    'Data Source=127.0.0.1,1433;Encrypt=False',
    'Server=$server;Database=parish',
    'const server = createServer();',
    'if (server === undefined) return;',
    'server: { port: 65319 },',
  ]) {
    assert.deepEqual(kinds(text), [], text);
  }
});

test('a very long line is checked quickly', () => {
  const started = Date.now();

  const findings = find(`${'a'.repeat(100_000)} ${email('someone', 'mail.invalid')}`);

  assert.equal(findings.length, 1);
  assert.ok(Date.now() - started < 5_000, `took ${Date.now() - started} ms`);
});

test('a private word is found as a whole word, without case', () => {
  for (const text of ['ZorBlat', 'ask zorblat.', 'backup_zorblat_1', 'C--zorblat-repo']) {
    assert.deepEqual(kinds(text), ['private word'], text);
  }
  for (const text of ['zorblatting', 'azorblat', 'zorblat2']) {
    assert.deepEqual(kinds(text), [], text);
  }
});

test('private words are compared after NFC', () => {
  const composed = 'Zorb\u00e9';
  const decomposed = 'Zorbe\u0301';

  assert.equal(find(`ask ${decomposed} today`, [composed]).length, 1);
  assert.equal(find(`ask ${composed} today`, [decomposed]).length, 1);
});

test('findings are sorted by file and line and show two characters of the match', () => {
  const findings = findPrivateDetails(
    [
      { file: 'b.txt', line: 1, text: word },
      { file: 'a.txt', line: 10, text: word },
      { file: 'a.txt', line: 3, text: word },
      { file: 'a.txt', line: 2, text: word },
    ],
    [word],
  );

  assert.deepEqual(
    findings.map(({ file, line, masked }) => `${file}:${line} ${masked}`),
    ['a.txt:2 zo***', 'a.txt:3 zo***', 'a.txt:10 zo***', 'b.txt:1 zo***'],
  );
  assert.ok(!JSON.stringify(findings).includes(word));
});

async function makeRepo(t, { list = `# private\n${word}\n` } = {}) {
  const base = await mkdtemp(join(tmpdir(), 'olmcp-gate-'));
  t.after(() => rm(base, { recursive: true, force: true }));
  const dir = join(base, 'repo');
  const globalConfig = join(base, 'gitconfig');
  const listPath = join(base, 'private-words.txt');
  await mkdir(dir);
  await writeFile(globalConfig, '');

  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')));
  env.GIT_CONFIG_GLOBAL = globalConfig;
  env.GIT_CONFIG_NOSYSTEM = '1';

  const run = (command, args, extra = {}) => {
    const result = spawnSync(command, args, {
      cwd: dir,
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
    return result;
  };
  git('init', '--quiet', '--initial-branch=trunk');
  git('config', 'user.name', 'Test User');
  git('config', 'user.email', 'test@example.test');
  git('config', 'core.autocrlf', 'false');
  if (list !== null) await writeFile(listPath, list);
  git('config', 'olmcp.privateWords', listPath.replaceAll('\\', '/'));

  const stage = async (name, content) => {
    await writeFile(join(dir, name), content);
    git('add', '--', name);
  };
  return {
    git,
    stage,
    write: (name, content) => writeFile(join(dir, name), content),
    async commit(name, content, { message = 'change', env: extra = {} } = {}) {
      await stage(name, content);
      const result = run('git', ['commit', '--quiet', '-m', message], extra);
      assert.equal(result.status, 0, result.output);
    },
    check: (...args) => run(process.execPath, [script, ...args]),
  };
}

test('a staged private word exits 1 and is masked', async (t) => {
  const repo = await makeRepo(t);
  await repo.stage('two words.txt', `first\nask ${word}\n`);

  const run = repo.check('--staged');

  assert.equal(run.status, 1, run.output);
  assert.match(run.output, /two words\.txt:2: private word: zo\*\*\*/);
  assert.ok(!run.output.includes(word));
});

test('a private word in a file name is not printed', async (t) => {
  const repo = await makeRepo(t);
  await repo.stage(`${word}.txt`, `ask ${word}\n`);

  const run = repo.check('--staged');

  assert.equal(run.status, 1, run.output);
  assert.ok(!run.output.includes(word), run.output);
});

test('the name of a new, renamed or binary file is checked', async (t) => {
  const added = await makeRepo(t);
  await added.stage(`${word}.bin`, Buffer.from('\0\0'));
  const renamed = await makeRepo(t);
  await renamed.commit('a.txt', 'one\ntwo\nthree\n');
  renamed.git('mv', 'a.txt', `note ${word}.txt`);

  for (const repo of [added, renamed]) {
    const run = repo.check('--staged');

    assert.equal(run.status, 1, run.output);
    assert.match(run.output, /name:1: private word: zo\*\*\*/);
    assert.ok(!run.output.includes(word), run.output);
  }
});

test('the old name of a removed or renamed file does not count', async (t) => {
  const repo = await makeRepo(t);
  await repo.commit(`${word}.txt`, 'one\ntwo\nthree\n');
  repo.git('mv', `${word}.txt`, 'clean.txt');

  const run = repo.check('--staged');

  assert.equal(run.status, 0, run.output);
});

test('a message file is checked and its findings are masked', async (t) => {
  const repo = await makeRepo(t);
  await repo.write('message', `title\n\nask ${word}\n`);
  const bad = repo.check('--message', 'message');
  await repo.write('message', 'title\n\nall clean\n');
  const good = repo.check('--message', 'message');

  assert.equal(bad.status, 1, bad.output);
  assert.match(bad.output, /commit message:3: private word: zo\*\*\*/);
  assert.ok(!bad.output.includes(word), bad.output);
  assert.equal(good.status, 0, good.output);
});

test('a message check with no file, or with one that is missing, exits 2', async (t) => {
  const repo = await makeRepo(t);

  assert.equal(repo.check('--message').status, 2);
  assert.equal(repo.check('--message', 'no-such-file').status, 2);
});

test('a Linux or Mac home folder path is refused', () => {
  const lines = (...texts) => texts.map((text, index) => ({ file: 'a.txt', line: index + 1, text }));
  const homes = ['home', 'Users'].map((folder) => `/${folder}/${word}`);

  for (const home of homes) {
    for (const text of [home, `cd "${home}/project"`, `file://${home}/a.txt`]) {
      const found = findPrivateDetails(lines(text), []);
      assert.equal(found.length, 1, text);
      assert.match(JSON.stringify(found), /home folder path/);
    }
  }
  for (const text of ['/home/runner/work', '/home/<name>/a', '/Users/$USER/a', '/api/v1/users/12', 'src/Users/List.cs', '/home']) {
    assert.deepEqual(findPrivateDetails(lines(text), []), [], text);
  }
});

test('a home folder path after a colon is refused, once', () => {
  const [home, users] = ['home', 'Users'].map((folder) => `/${folder}/jdoe`);
  for (const text of [`path:${home}`, `PATH=/usr/bin:${home}/bin`, `host:${users}/a`, `d:${home}`]) {
    assert.deepEqual(kinds(text), ['home folder path'], text);
  }
  assert.deepEqual(kinds(`C:${users}`), ['local user path']);
  assert.deepEqual(kinds('path:/home/runner/work'), []);
});

test('only added lines count', async (t) => {
  const repo = await makeRepo(t);
  await repo.commit('a.txt', `keep\nask ${word}\n`);
  await repo.stage('a.txt', 'keep\n');

  const run = repo.check('--staged');

  assert.equal(run.status, 0, run.output);
});

test('the staged content is checked, not the working file', async (t) => {
  const repo = await makeRepo(t);
  await repo.stage('a.txt', `ask ${word}\n`);
  await repo.write('a.txt', 'clean now\n');
  assert.equal(repo.check('--staged').status, 1);

  await repo.stage('a.txt', 'clean now\n');
  await repo.write('a.txt', `ask ${word}\n`);
  assert.equal(repo.check('--staged').status, 0);
});

test('a commit with no added text is clean', async (t) => {
  const repo = await makeRepo(t);

  const run = repo.check('--staged');

  assert.equal(run.status, 0, run.output);
});

test('binary files are skipped', async (t) => {
  const repo = await makeRepo(t);
  await repo.stage('a.bin', Buffer.from(`\0\0${word}\n`));

  const run = repo.check('--staged');

  assert.equal(run.status, 0, run.output);
});

test('a git setting that marks a text file as binary does not hide a private word', async (t) => {
  const repo = await makeRepo(t);
  await repo.stage('.gitattributes', '*.png binary\n');
  await repo.stage('notes.png', `ask ${word}\n`);
  assert.equal(repo.check('--staged').status, 1);
  repo.git('commit', '--quiet', '-m', 'add notes');

  const run = repo.check('--history');

  assert.equal(run.status, 1, run.output);
  assert.match(run.output, /notes\.png:1: private word/);
});

test('a list saved with a byte order mark still finds its first word', async (t) => {
  const repo = await makeRepo(t, { list: `\uFEFF${word}\r\n` });
  await repo.stage('a.txt', `ask ${word}\n`);

  assert.equal(repo.check('--staged').status, 1);
});

for (const [name, list] of [
  ['a missing list file', null],
  ['a list with no words', '# nothing yet\n\n'],
  ['a list saved as UTF-16', Buffer.from(`\uFEFF${word}\n`, 'utf16le')],
]) {
  test(`${name} exits 2 and says what to set`, async (t) => {
    const repo = await makeRepo(t, { list });

    const run = repo.check('--staged');

    assert.equal(run.status, 2, run.output);
    assert.match(run.output, /olmcp\.privateWords/);
  });
}

test('a missing list setting exits 2 and says what to set', async (t) => {
  const repo = await makeRepo(t);
  repo.git('config', '--unset', 'olmcp.privateWords');

  const run = repo.check('--staged');

  assert.equal(run.status, 2, run.output);
  assert.match(run.output, /git config --local olmcp\.privateWords/);
});

test('an unknown mode exits 2', async (t) => {
  const repo = await makeRepo(t);

  assert.equal(repo.check().status, 2);
  assert.equal(repo.check('--everything').status, 2);
});

test('history mode is clean for a clean history', async (t) => {
  const repo = await makeRepo(t);
  await repo.commit('a.txt', 'hello\n');

  const run = repo.check('--history');

  assert.equal(run.status, 0, run.output);
});

test('history mode reads removed files, messages, addresses and every branch', async (t) => {
  const repo = await makeRepo(t);
  await repo.commit('a.txt', 'hello\n');
  repo.git('checkout', '--quiet', '-b', 'side');
  await repo.commit('side.txt', `ask ${word}\n`);
  await repo.commit('side.txt', 'gone now\n');
  repo.git('checkout', '--quiet', 'trunk');
  await repo.commit('b.txt', 'one\n', { message: `note for ${word}` });
  await repo.commit('c.txt', 'two\n', { env: { GIT_AUTHOR_EMAIL: email('writer', 'mail.invalid') } });
  await repo.commit('d.txt', 'three\n', { env: { GIT_COMMITTER_EMAIL: email('sender', 'mail.invalid') } });

  const run = repo.check('--history');

  assert.equal(run.status, 1, run.output);
  assert.match(run.output, /side\.txt:1: private word/);
  assert.match(run.output, /message:1: private word/);
  assert.match(run.output, /author address:1: email address: wr\*\*\*/);
  assert.match(run.output, /committer address:1: email address: se\*\*\*/);
  assert.ok(!run.output.includes(word));
});

test('history mode reads the name of every file ever added', async (t) => {
  const repo = await makeRepo(t);
  await repo.commit(`${word}.bin`, Buffer.from('\0\0'));
  repo.git('rm', '--quiet', `${word}.bin`);
  repo.git('commit', '--quiet', '-m', 'remove it');

  const run = repo.check('--history');

  assert.equal(run.status, 1, run.output);
  assert.match(run.output, /commit [0-9a-f]{7} .* name:1: private word/);
  assert.ok(!run.output.includes(word), run.output);
});

test('history mode reads what a merge commit adds', async (t) => {
  const repo = await makeRepo(t);
  await repo.commit('a.txt', 'hello\n');
  repo.git('checkout', '--quiet', '-b', 'side');
  await repo.commit('side.txt', 'side\n');
  repo.git('checkout', '--quiet', 'trunk');
  repo.git('merge', '--quiet', '--no-ff', '--no-commit', 'side');
  await repo.stage('merged.txt', `ask ${word}\n`);
  repo.git('commit', '--quiet', '-m', 'merge side');

  const run = repo.check('--history');

  assert.equal(run.status, 1, run.output);
  assert.match(run.output, /merged\.txt:1: private word/);
});

test('history mode reads author, committer and tagger names', async (t) => {
  const repo = await makeRepo(t);
  await repo.commit('a.txt', 'one\n', { env: { GIT_AUTHOR_NAME: `Ask ${word}` } });
  await repo.commit('b.txt', 'two\n', { env: { GIT_COMMITTER_NAME: `Ask ${word}` } });
  repo.git('-c', `user.name=Ask ${word}`, '-c', `user.email=${email('tagger', 'mail.invalid')}`, 'tag', '-a', 'v1', '-m', 'first');

  const run = repo.check('--history');

  assert.equal(run.status, 1, run.output);
  assert.match(run.output, /author name:1: private word: zo\*\*\*/);
  assert.match(run.output, /committer name:1: private word: zo\*\*\*/);
  assert.match(run.output, /tagger name:1: private word: zo\*\*\*/);
  assert.match(run.output, /tagger address:1: email address: ta\*\*\*/);
  assert.match(run.output, /private details found: 4\b/);
  assert.ok(!run.output.includes(word), run.output);
});

test('history mode reads tag messages and the names of branches and tags', async (t) => {
  const repo = await makeRepo(t);
  await repo.commit('a.txt', 'one\n');
  repo.git('tag', '-a', 'v1', '-m', 'first', '-m', `ask ${word}`);
  repo.git('tag', `v2-${word}`);
  repo.git('branch', `side/${word}`);

  const run = repo.check('--history');

  assert.equal(run.status, 1, run.output);
  assert.match(run.output, /refs\/tags\/v1 message:3: private word: zo\*\*\*/);
  assert.match(run.output, /refs\/tags\/v2-zo\*\*\* name:1: private word/);
  assert.match(run.output, /refs\/heads\/side\/zo\*\*\* name:1: private word/);
  assert.match(run.output, /private details found: 3\b/);
  assert.ok(!run.output.includes(word), run.output);
});

test('history mode passes clean names, branches and tags', async (t) => {
  const repo = await makeRepo(t);
  await repo.commit('a.txt', 'one\n');
  repo.git('branch', 'side/work');
  repo.git('tag', 'v1');
  repo.git('tag', '-a', 'v2', '-m', 'second');

  const run = repo.check('--history');

  assert.equal(run.status, 0, run.output);
});

// Temporary repositories and a stand-in for dotnet ef, so no test needs .NET.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { run, startOf } from './migration-script.mjs';

const script = fileURLToPath(new URL('./migration-script.mjs', import.meta.url));
const folder = 'OLMCP.Server/Data/Migrations';
const project = 'OLMCP.Server/OLMCP.Server.csproj';
const limit = 1024 * 1024;
const A = '20260101000000_First';
const B = '20260102000000_Second';
const C = '20260103000000_Third';

// Text that the stand-in writes. Nothing runs it.
const sample = 'CREATE TABLE [SampleNotes] (\n    [Id] int NOT NULL\n);\nGO\n';

const main = (name) => `${folder}/${name}.cs`;
const designer = (name) => `${folder}/${name}.Designer.cs`;
const snapshot = `${folder}/AppDbContextModelSnapshot.cs`;
const migration = (name, text = '// one\n') => ({ [main(name)]: text, [designer(name)]: text });

test('the script starts at the migration just before the first changed one', () => {
  const all = [A, B, C];

  assert.equal(startOf(all, [C]), B);
  assert.equal(startOf(all, [A]), '0');
  assert.equal(startOf(all, [B, C]), A);
  assert.equal(startOf(all, [C, B]), A);
  assert.equal(startOf(all, []), null);
});

test('a removed migration starts at the last one that sorts before it, or 0', () => {
  assert.equal(startOf([A, C], [B]), A);
  assert.equal(startOf([A, B], [C]), B);
  assert.equal(startOf([B, C], [A]), '0');
  assert.equal(startOf([], [A]), '0');
});

// A merge commit as GitHub makes it: HEAD^1 is main and HEAD^2 is the pull request.
async function makeRepo(t, { before, change, remove = [], merged = true }) {
  const base = await mkdtemp(join(tmpdir(), 'olmcp-script-'));
  t.after(() => rm(base, { recursive: true, force: true }));
  const root = join(base, 'repo');
  const globalConfig = join(base, 'gitconfig');
  await mkdir(root);
  await writeFile(globalConfig, '');

  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^(GIT_|GITHUB_)/i.test(key)));
  env.GIT_CONFIG_GLOBAL = globalConfig;
  env.GIT_CONFIG_NOSYSTEM = '1';

  const git = (...args) => {
    const user = ['-c', 'user.name=Test User', '-c', 'user.email=test@example.test'];
    const done = spawnSync('git', [...user, ...args], { cwd: root, env, encoding: 'utf8', timeout: 60_000 });
    assert.equal(done.status, 0, done.stderr);
  };
  const commit = async (files) => {
    for (const [name, text] of Object.entries(files)) {
      await mkdir(dirname(join(root, name)), { recursive: true });
      await writeFile(join(root, name), text);
    }
    git('add', '--all');
    git('commit', '--quiet', '--allow-empty', '-m', 'test: x');
  };

  git('init', '--quiet', '--initial-branch=trunk');
  await commit({ 'readme.md': 'x\n', ...before });
  git('switch', '--quiet', '-c', 'pull');
  for (const name of remove) await rm(join(root, name));
  await commit(change);
  git('switch', '--quiet', 'trunk');
  if (merged) git('merge', '--quiet', '--no-ff', '-m', 'test: merge', 'pull');
  return { root, page: join(base, 'page.md') };
}

const two = { ...migration(A), ...migration(B), [snapshot]: '// two\n' };
const adding = { before: two, change: { ...migration(C), [snapshot]: '// three\n' } };

// Stands in for dotnet ef. It writes the text to the file that was asked for.
function standIn(text = sample, status = 0) {
  const calls = [];
  const tool = (args) => {
    calls.push(args);
    if (text !== null) writeFileSync(args[args.indexOf('--output') + 1], text);
    return { status, stdout: '', stderr: status === 0 ? '' : 'Build failed.' };
  };
  return { tool, calls };
}

function gate(args, root, { page, env = { GITHUB_STEP_SUMMARY: page }, ...stub } = {}) {
  const { tool, calls } = standIn(stub.text, stub.status);
  const output = [];
  const status = run(args, {
    root,
    env,
    tool,
    log: (text) => output.push(text),
    report: (text) => output.push(text),
  });
  const written = page && existsSync(page) ? readFileSync(page, 'utf8') : '';
  return { status, calls, output: output.join('\n'), page: written };
}

async function newPart(t, repo, stub) {
  const { root, page } = await makeRepo(t, repo);
  return gate(['new-part'], root, { page, ...stub });
}

const startArgs = (start) => ['migrations', 'script', start, '--idempotent', '--project', project, '--output'];

test('a new migration is shown with a title, its start migration and the script', async (t) => {
  const done = await newPart(t, adding);

  assert.equal(done.status, 0, done.output);
  assert.equal(done.calls.length, 1);
  assert.deepEqual(done.calls[0].slice(0, -1), startArgs(B));
  assert.equal(
    done.page,
    `## New part of the database script\n\nStart migration: \`${B}\`\n\n\`\`\`sql\n${sample}\`\`\`\n`,
  );
});

test('the first migration starts from an empty database', async (t) => {
  const done = await newPart(t, { before: {}, change: migration(A) });

  assert.equal(done.status, 0, done.output);
  assert.deepEqual(done.calls[0].slice(0, -1), startArgs('0'));
  assert.match(done.page, /^Start migration: `0` \(an empty database\)$/m);
});

test('the text is added after what the page already holds', async (t) => {
  const { root, page } = await makeRepo(t, adding);
  await writeFile(page, 'earlier text\n');

  const done = gate(['new-part'], root, { page });

  assert.equal(done.status, 0, done.output);
  assert.ok(done.page.startsWith('earlier text\n## New part'), done.page);
});

test('a byte order mark is left out and a script with no last line break still closes', async (t) => {
  const done = await newPart(t, adding, { text: '\uFEFFGO' });

  assert.equal(done.status, 0, done.output);
  assert.ok(done.page.endsWith('```sql\nGO\n```\n'), JSON.stringify(done.page));
});

test('a changed migration that is on main is named in the first line', async (t) => {
  const done = await newPart(t, { before: two, change: { [main(B)]: '// changed\n' } });

  assert.equal(done.status, 0, done.output);
  assert.deepEqual(done.calls[0].slice(0, -1), startArgs(A));
  assert.equal(
    done.page.split('\n')[0],
    `**This pull request changes or removes a migration that is already on main: \`${B}\`.**`,
  );
});

test('a changed Designer file counts for its migration', async (t) => {
  const done = await newPart(t, { before: two, change: { [designer(A)]: '// changed\n' } });

  assert.equal(done.status, 0, done.output);
  assert.deepEqual(done.calls[0].slice(0, -1), startArgs('0'));
  assert.ok(done.page.split('\n')[0].includes(A), done.page);
});

test('a removed migration is named, and the script starts before it', async (t) => {
  const done = await newPart(t, {
    before: { ...two, ...migration(C) },
    change: {},
    remove: [main(B), designer(B)],
  });

  assert.equal(done.status, 0, done.output);
  assert.deepEqual(done.calls[0].slice(0, -1), startArgs(A));
  assert.match(done.page.split('\n')[0], /changes or removes a migration that is already on main/);
  assert.ok(done.page.split('\n')[0].includes(B), done.page);
});

test('with the last migration removed there is no script to make', async (t) => {
  const done = await newPart(t, { before: two, change: {}, remove: [main(B), designer(B)] });

  assert.equal(done.status, 0, done.output);
  assert.equal(done.calls.length, 0);
  assert.ok(done.page.split('\n')[0].includes(B), done.page);
  assert.match(done.page, /No migration comes after it, so there is no script to show\./);
});

test('a change outside the migrations, or of the snapshot alone, does not start the tool', async (t) => {
  for (const change of [{ 'readme.md': 'y\n' }, { [snapshot]: '// other\n' }, { [`${folder}/notes.txt`]: 'y\n' }]) {
    const done = await newPart(t, { before: two, change });

    assert.equal(done.status, 0, done.output);
    assert.equal(done.calls.length, 0, JSON.stringify(change));
    assert.equal(done.page, 'This pull request does not change the database.\n');
  }
});

test('an odd migration name ends with 2 before the tool', async (t) => {
  for (const name of ['Helpers', '2026_Short', '20260103000000_bad-name', '20260103000000_', '-x']) {
    const done = await newPart(t, { before: two, change: { [main(name)]: '// odd\n' } });

    assert.equal(done.status, 2, `${name} ${done.output}`);
    assert.equal(done.calls.length, 0, name);
    assert.match(done.output, /has no migration name/);
    assert.equal(done.page, '');
  }
});

test('a script with backticks cannot close the code block', async (t) => {
  for (const [inside, fence] of [
    ['```', '````'],
    ['`````', '``````'],
    ['`', '```'],
  ]) {
    const text = `-- a\n${inside}\n## not a heading\n`;

    const done = await newPart(t, adding, { text });

    assert.equal(done.status, 0, done.output);
    assert.ok(done.page.endsWith(`\n\n${fence}sql\n${text}${fence}\n`), done.page);
  }
});

test('the added text may hold 1048576 bytes, and one byte more ends with 1', async (t) => {
  const { root, page } = await makeRepo(t, adding);
  const small = gate(['new-part'], root, { page, text: 'x\n' });
  const around = Buffer.byteLength(small.page) - 2;

  for (const [bytes, status] of [
    [limit, 0],
    [limit + 1, 1],
  ]) {
    await rm(page, { force: true });

    const done = gate(['new-part'], root, { page, text: `${'x'.repeat(bytes - around - 1)}\n` });

    assert.equal(done.status, status, done.output);
    assert.equal(Buffer.byteLength(done.page), status === 0 ? limit : 0);
    if (status === 1) assert.match(done.output, /too large for the page/);
  }
});

test('a tool that fails or writes nothing ends with 2 and adds nothing to the page', async (t) => {
  for (const stub of [{ status: 1 }, { text: '' }, { text: '\uFEFF\n' }, { text: null }]) {
    const done = await newPart(t, adding, stub);

    assert.equal(done.status, 2, `${JSON.stringify(stub)} ${done.output}`);
    assert.match(done.output, /could not be made/);
    assert.equal(done.page, '');
  }
});

test('new-part needs a merge commit and the run page file', async (t) => {
  const plain = await newPart(t, { ...adding, merged: false });
  assert.equal(plain.status, 2, plain.output);
  assert.match(plain.output, /not the merge commit of a pull request/);
  assert.equal(plain.calls.length, 0);

  const { root } = await makeRepo(t, adding);
  const nowhere = gate(['new-part'], root, { env: {} });
  assert.equal(nowhere.status, 2, nowhere.output);
  assert.match(nowhere.output, /set GITHUB_STEP_SUMMARY/);
  assert.equal(nowhere.calls.length, 0);
});

async function folderFor(t) {
  const root = await mkdtemp(join(tmpdir(), 'olmcp-full-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  return root;
}

// Shaped like the ids in a real script: each is named more than once.
const holding = `N'${A}' N'${A}'\nN'${B}' N'10.0.16'\n`;

test('full makes the folder, asks for the whole script and counts its migrations', async (t) => {
  const root = await folderFor(t);

  const done = gate(['full', 'TestResults/sql/migrations.sql'], root, { text: holding });

  assert.equal(done.status, 0, done.output);
  const output = join(root, 'TestResults', 'sql', 'migrations.sql');
  assert.deepEqual(done.calls, [['migrations', 'script', '--idempotent', '--project', project, '--output', output]]);
  assert.equal(readFileSync(output, 'utf8'), holding);
  assert.match(done.output, /holds 2 migrations/);
});

test('full ends with 2 for a tool that fails, an empty file and an old file', async (t) => {
  for (const stub of [{ status: 1 }, { text: '' }, { text: null }]) {
    const root = await folderFor(t);
    await writeFile(join(root, 'migrations.sql'), holding);

    const done = gate(['full', 'migrations.sql'], root, stub);

    assert.equal(done.status, 2, `${JSON.stringify(stub)} ${done.output}`);
    assert.match(done.output, /could not be made/);
  }
});

test('any other call ends with 2 and does not start the tool', async (t) => {
  const root = await folderFor(t);

  for (const args of [[], ['full'], ['full', 'a.sql', 'b.sql'], ['new-part', 'x'], ['other']]) {
    const done = gate(args, root);

    assert.equal(done.status, 2, JSON.stringify(args));
    assert.equal(done.calls.length, 0);
    assert.match(done.output, /full <file> or new-part/);
  }
});

test('the script run with no mode ends with 2', () => {
  const done = spawnSync(process.execPath, [script], { encoding: 'utf8', timeout: 60_000 });

  assert.equal(done.status, 2, done.stderr);
});

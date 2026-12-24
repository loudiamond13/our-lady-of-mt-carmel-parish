// A stand-in records the docker calls. No test starts a container.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { run, runDocker } from './apply-migrations.mjs';

const script = fileURLToPath(new URL('./apply-migrations.mjs', import.meta.url));
const id = '0123456789abcdef'.repeat(4);
const database = 'OlmcpScriptCheck';
const file = 'package/database/migrations.sql';
const A = '20260101000000_First';
const B = '20260102000000_Second';

// As sqlcmd prints a list with no header.
const listing = (...names) => `${names.join('\r\n')}\r\n\r\n(${names.length} rows affected)\r\n`;

// The two statements are written in the script alone, so each is known here by its shape.
const isCreate = (text) => new RegExp(`^CREATE DATABASE \\[${database}\\]$`).test(text);
const isList = (text) => /\bMigrationId\b.*\b__EFMigrationsHistory\b.*\bORDER BY\b/.test(text);
const afterQ = (args) => (args.includes('-Q') ? args[args.indexOf('-Q') + 1] : undefined);

function gate({ args = [id, database, file], lists = [listing(A, B), listing(A, B)], fail, answer } = {}) {
  const calls = [];
  const output = [];
  let read = 0;
  const docker = (list) => {
    calls.push(list);
    if (calls.length === fail) return answer ?? { status: 1, stdout: 'Msg 102, Level 15', stderr: '' };
    return { status: 0, stdout: isList(afterQ(list) ?? '') ? lists[read++] : '', stderr: '' };
  };
  const status = run(args, { docker, log: (text) => output.push(text), report: (text) => output.push(text) });
  return { status, calls, output: output.join('\n') };
}

test('the script is copied in, the database made, and the script and the list run twice', () => {
  const done = gate();

  assert.equal(done.status, 0, done.output);
  const sqlcmd = ['exec', id, '/opt/mssql-tools18/bin/sqlcmd', '-C', '-b', '-I', '-S', 'localhost', '-U', 'sa'];
  const apply = [...sqlcmd, '-d', database, '-i', '/tmp/migrations.sql'];
  const list = [...sqlcmd, '-d', database, '-h', '-1', '-W', '-Q', '<list>'];
  const named = done.calls.map((call) =>
    call.map((arg, at) => {
      if (call[at - 1] !== '-Q') return arg;
      if (isCreate(arg)) return '<create>';
      return isList(arg) ? '<list>' : arg;
    }),
  );
  assert.deepEqual(named, [
    ['cp', resolve(file), `${id}:/tmp/migrations.sql`],
    [...sqlcmd, '-Q', '<create>'],
    apply,
    list,
    apply,
    list,
  ]);
  assert.match(done.output, /both runs passed, 2 migrations applied/);
});

test('the calls hold two SQL statements, and no other', () => {
  const { calls } = gate();

  const statements = new Set(calls.map(afterQ).filter(Boolean));
  assert.equal(statements.size, 2);
  const [create, list] = [...statements];
  assert.ok(isCreate(create), create);
  assert.ok(isList(list), list);
  for (const text of statements) assert.doesNotMatch(text, /;|\n|\bGO\b/);
  // Any other text with a space could be a statement. The first call holds the file path.
  for (const call of calls.slice(1)) {
    const rest = call.filter((arg, at) => call[at - 1] !== '-Q');
    assert.deepEqual(rest.filter((arg) => /\s/.test(arg) || arg === '-q'), [], call.join(' '));
  }
});

test('no call holds a password or the password option', () => {
  const { calls } = gate();

  assert.equal(calls.length, 6);
  for (const arg of calls.flat()) {
    assert.doesNotMatch(arg, /password/i);
    assert.ok(!arg.startsWith('-P'), arg);
  }
});

test('a second list that differs ends with 1', () => {
  for (const second of [listing(A), listing(A, B, '20260103000000_Third'), listing(B, A), listing()]) {
    const done = gate({ lists: [listing(A, B), second] });

    assert.equal(done.status, 1, `${JSON.stringify(second)} ${done.output}`);
    assert.match(done.output, /the second run changed the list of applied migrations/);
  }
});

test('an empty list ends with 1', () => {
  const done = gate({ lists: [listing(), listing()] });

  assert.equal(done.status, 1, done.output);
  assert.match(done.output, /no migration is listed as applied/);
});

test('a call that fails stops the rest and ends with 2', () => {
  for (let fail = 1; fail <= 6; fail += 1) {
    const done = gate({ fail });

    assert.equal(done.status, 2, `${fail} ${done.output}`);
    assert.equal(done.calls.length, fail);
    assert.ok(done.output.includes('"Msg 102, Level 15"'), done.output);
  }
});

test('the error text is quoted, so no line of it is a command of the run', () => {
  const answer = { status: 1, stdout: '::warning::from the script\n', stderr: '::add-mask::x\n' };

  const done = gate({ fail: 3, answer });

  assert.equal(done.status, 2, done.output);
  assert.ok(done.output.includes('the first run'), done.output);
  assert.ok(done.output.includes(JSON.stringify('::add-mask::x\n::warning::from the script')), done.output);
  assert.doesNotMatch(done.output, /^::/m);
});

test('a docker that does not start or is stopped ends with 2', () => {
  for (const answer of [{ status: null, error: new Error('spawn docker ENOENT') }, { status: null }]) {
    const done = gate({ fail: 1, answer });

    assert.equal(done.status, 2, done.output);
    assert.equal(done.calls.length, 1);
  }

  const missing = runDocker(['version'], { command: 'olmcp-no-such-command' });
  assert.ok(missing.error);
});

test('a container id of 12 to 64 hex characters is taken', () => {
  for (const container of ['0123456789ab', 'ABCDEF012345', 'a'.repeat(64)]) {
    const done = gate({ args: [container, database, file] });

    assert.equal(done.status, 0, `${container} ${done.output}`);
  }
});

test('a bad container id or database name ends with 2 before any call', () => {
  for (const args of [
    ['0123456789a', database, file],
    ['a'.repeat(65), database, file],
    ['0123456789ag', database, file],
    ['-0123456789ab', database, file],
    ['', database, file],
    [id, 'a-b', file],
    [id, 'a b', file],
    [id, 'a]b', file],
    [id, "a'b", file],
    [id, '', file],
    [],
    [id, database],
    [id, database, ''],
    [id, database, file, 'more'],
  ]) {
    const done = gate({ args });

    assert.equal(done.status, 2, `${JSON.stringify(args)} ${done.output}`);
    assert.equal(done.calls.length, 0, JSON.stringify(args));
  }
});

test('the script run with no arguments ends with 2', () => {
  const done = spawnSync(process.execPath, [script], { encoding: 'utf8', timeout: 60_000 });

  assert.equal(done.status, 2, done.stderr);
});

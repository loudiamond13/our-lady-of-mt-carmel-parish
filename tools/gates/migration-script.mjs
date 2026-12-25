// Makes the database script with dotnet ef: the whole script, or the new part of a pull request
// for its run page (D-127). Needs `dotnet tool restore` first. No database is contacted.
// Usage: node tools/gates/migration-script.mjs full <file> | new-part
// new-part runs on the merge commit of a pull request and reads GITHUB_STEP_SUMMARY.
// Exit codes: 0 done, 1 the new part is too large for the page, 2 it could not be made.
import { spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { git } from './git-changes.mjs';

const folder = 'OLMCP.Server/Data/Migrations';
const project = 'OLMCP.Server/OLMCP.Server.csproj';
// What one step may add to the run page.
const pageLimit = 1024 * 1024;

export const migrationName = /^\d{14}_[A-Za-z0-9_]+$/;

// The migration a file belongs to, or null for a file that is none.
function migrationOf(path) {
  const file = basename(path);
  if (!/\.cs$/i.test(file)) return null;
  const name = file.replace(/(\.designer)?\.cs$/i, '');
  if (migrationName.test(name)) return name;
  if (/ModelSnapshot\.cs$/.test(file)) return null;
  throw new Error(`a file in ${folder} has no migration name: ${JSON.stringify(file)}`);
}

const migrationsIn = (paths) => [...new Set(paths.map(migrationOf).filter(Boolean))].sort();

// A Designer file alone is no migration.
export function migrationsOnDisk(root) {
  let files;
  try {
    files = readdirSync(join(root, folder), { recursive: true });
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
  return migrationsIn(files.filter((file) => !/\.designer\.cs$/i.test(file)));
}

// The migration just before the first changed one, '0' for none, or null when nothing changed.
export function startOf(all, changed) {
  if (changed.length === 0) return null;
  const first = [...changed].sort()[0];
  return all.filter((name) => name < first).sort().at(-1) ?? '0';
}

const listed = (text) => text.split('\0').slice(0, -1);

function changesOf(root) {
  // The checkout of a pull request is a merge commit, so HEAD^1 is the base branch.
  try {
    git('-C', root, 'rev-parse', '--verify', '--quiet', 'HEAD^2');
  } catch {
    throw new Error('HEAD is not the merge commit of a pull request');
  }
  const diff = git('-C', root, 'diff', '--name-only', '-z', '--no-renames', 'HEAD^1', 'HEAD', '--', folder);
  const changed = migrationsIn(listed(diff));
  if (changed.length === 0) return { changed, onMain: [] };
  const base = git('-C', root, 'ls-tree', '-r', '--name-only', '-z', 'HEAD^1', '--', folder);
  const onBase = new Set(migrationsIn(listed(base)));
  return { changed, onMain: changed.filter((name) => onBase.has(name)) };
}

export function runTool(args, { root, command = 'dotnet' }) {
  return spawnSync(command, ['tool', 'run', 'dotnet-ef', '--', ...args], {
    cwd: root,
    env: { ...process.env, DOTNET_CLI_TELEMETRY_OPTOUT: '1', DOTNET_NOLOGO: '1' },
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    maxBuffer: 64 * 1024 * 1024,
    timeout: 10 * 60 * 1000,
  });
}

function makeScript(tool, from, output) {
  // An old file must not pass as the new one.
  rmSync(output, { force: true });
  const range = from === null ? [] : [from];
  const args = ['migrations', 'script', ...range, '--idempotent', '--project', project, '--output', output];
  const { status, stdout, stderr, error } = tool(args);
  if (error || status !== 0) {
    // Quoted, so no line of it can act as a command of the run.
    const said = JSON.stringify(`${stderr ?? ''}${stdout ?? ''}`.trim().slice(-2000));
    throw new Error(`dotnet ef failed (${error?.code ?? error?.message ?? `exit ${status}`}) ${said}`);
  }
  const text = existsSync(output) ? readFileSync(output, 'utf8').replace(/^\uFEFF/, '') : '';
  if (text.trim() === '') throw new Error('dotnet ef wrote an empty script');
  return text;
}

function full(output, { tool, log }) {
  mkdirSync(dirname(output), { recursive: true });
  const text = makeScript(tool, null, output);
  const count = new Set(text.match(/N'\d{14}_[A-Za-z0-9_]+'/g)).size;
  log(`the database script holds ${count} migration${count === 1 ? '' : 's'}`);
  return 0;
}

// The fence is longer than any run of backticks inside, so the script cannot end the block.
function fenced(script) {
  const longest = (script.match(/`+/g) ?? []).reduce((most, ticks) => Math.max(most, ticks.length), 2);
  const fence = '`'.repeat(longest + 1);
  return `${fence}sql\n${script.replace(/\n?$/, '\n')}${fence}`;
}

function scriptAfter(tool, start) {
  const temp = mkdtempSync(join(tmpdir(), 'olmcp-new-part-'));
  try {
    return makeScript(tool, start, join(temp, 'new-part.sql'));
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

const code = (name) => `\`${name}\``;

function newPart({ root, env, tool, log, report }) {
  const page = env.GITHUB_STEP_SUMMARY;
  if (!page) throw new Error('set GITHUB_STEP_SUMMARY');
  const { changed, onMain } = changesOf(root);
  if (changed.length === 0) {
    appendFileSync(page, 'This pull request does not change the database.\n');
    log('this pull request does not change the database');
    return 0;
  }

  const all = migrationsOnDisk(root);
  const start = startOf(all, changed);
  const parts = [];
  if (onMain.length > 0) {
    const names = onMain.map(code).join(', ');
    parts.push(`**This pull request changes or removes a migration that is already on main: ${names}.**`);
  }
  parts.push('## New part of the database script');
  parts.push(`Start migration: ${code(start)}${start === '0' ? ' (an empty database)' : ''}`);
  parts.push(
    all.some((name) => name > start)
      ? fenced(scriptAfter(tool, start))
      : 'No migration comes after it, so there is no script to show.',
  );

  const text = `${parts.join('\n\n')}\n`;
  const size = Buffer.byteLength(text);
  if (size > pageLimit) {
    report(`the new part of the database script is too large for the page: ${size} bytes, the limit is ${pageLimit}`);
    return 1;
  }
  appendFileSync(page, text);
  log(`the run page shows the new part of the database script, from ${start}`);
  return 0;
}

export function run(args, options) {
  const { root, env = process.env, log = console.log, report = console.error } = options;
  const { tool = (list) => runTool(list, { root }) } = options;
  try {
    const [mode, file, ...rest] = args;
    if (mode === 'full' && file && rest.length === 0) return full(resolve(root, file), { tool, log });
    if (mode === 'new-part' && file === undefined) return newPart({ root, env, tool, log, report });
    throw new Error('give full <file> or new-part');
  } catch (error) {
    report(`the database script could not be made: ${error.message}`);
    return 2;
  }
}

// Anything but a plain import runs the script, so it cannot pass by doing nothing.
if (import.meta.main !== false) {
  process.exitCode = run(process.argv.slice(2), { root: fileURLToPath(new URL('../../', import.meta.url)) });
}

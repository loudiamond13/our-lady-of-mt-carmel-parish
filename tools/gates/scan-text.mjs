// Scans added lines and commit messages for secrets, each copied to a file with a plain name.
// The scanners skip some files by name, such as lock files and images, and never read messages.
// Usage: node tools/gates/scan-text.mjs <--staged | --history | --range | --message file> [scanner...]
// --range reads the commits from BASE_SHA to HEAD_SHA. The scanner is betterleaks when none is named.
// Exit codes: 0 clean, 1 findings, 2 the check could not run.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { addedLines, commitsOf, diffOptions, git, logChanges, logSettings, withoutAttributes } from './git-changes.mjs';

const known = ['betterleaks', 'gitleaks'];
const suffix = process.platform === 'win32' ? '.exe' : '';

// The scanners know that C# code such as "x.Password = password" holds no secret, but only in a .cs file.
const copyName = (name, index, part) => `${index}-${part}${/\.cs$/i.test(name) ? '.cs' : '.txt'}`;

// The scanners skip a file by the signature at its start, and the deepest one they know is at 32 KB.
const padding = Buffer.alloc(40_000, '\n');

// They read a file in blocks of 100,000 bytes and can miss a secret across a cut.
// So each copy is shorter than that, and neighbours share more than the longest secret.
const pieceSize = 40_000;
const shared = 10_000;

export function piecesOf(text) {
  const bytes = Buffer.from(text);
  const pieces = [];
  let start = 0;
  do {
    pieces.push(Buffer.concat([padding, bytes.subarray(start, start + pieceSize)]));
    start += pieceSize - shared;
  } while (start + shared < bytes.length);
  return pieces;
}

function perFile(diff) {
  const texts = new Map();
  for (const { file, text } of addedLines(diff)) {
    if (!texts.has(file)) texts.set(file, []);
    texts.get(file).push(text);
  }
  return [...texts].map(([name, lines]) => ({ name, text: `${lines.join('\n')}\n` }));
}

function messages(commits) {
  const fields = git(...logSettings, 'log', '--format=%H%x00%B%x00', ...commits, '--').split('\0');
  const found = [];
  for (let at = 0; at + 1 < fields.length; at += 2) {
    found.push({ name: `commit ${fields[at].trim().slice(0, 7)} message`, text: fields[at + 1] });
  }
  return found;
}

function textsOf(mode, path) {
  if (mode === '--message') {
    if (!path) throw new Error('name the message file');
    return [{ name: 'commit message', text: readFileSync(path, 'utf8') }];
  }
  const settings = [withoutAttributes(), ...logSettings];
  if (mode === '--staged') return perFile(git(...settings, 'diff', '--cached', ...diffOptions));
  const commits = commitsOf(mode, process.env);
  return [...perFile(git(...settings, ...logChanges, '-p', ...diffOptions, ...commits, '--')), ...messages(commits)];
}

export function scan(scanner, folder, report) {
  const program = fileURLToPath(new URL(`../bin/${scanner}${suffix}`, import.meta.url));
  if (!existsSync(program)) throw new Error(`${scanner} is missing. Run: bash tools/get-tools.sh ${scanner}`);
  // These settings can swap the scan rules for others.
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^(BETTER|GIT)LEAKS_/i.test(key)));
  const options = ['--redact', '--ignore-gitleaks-allow', '--no-banner', '--no-color'];
  const result = spawnSync(program, ['dir', ...options, '--report-format', 'json', '--report-path', report, '.'], {
    cwd: folder,
    env,
    encoding: 'utf8',
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  const findings = existsSync(report) ? (JSON.parse(readFileSync(report, 'utf8')) ?? []) : undefined;
  // Both scanners also exit 1 when they fail, so the report decides.
  if (!Array.isArray(findings) || result.status !== (findings.length > 0 ? 1 : 0)) {
    throw new Error(`${scanner} failed: ${result.error?.message ?? result.stderr}`);
  }
  return findings;
}

function run(mode, ...rest) {
  let base;
  try {
    if (!['--staged', '--history', '--range', '--message'].includes(mode)) {
      throw new Error('use --staged, --history, --range or --message');
    }
    const path = mode === '--message' ? rest.shift() : undefined;
    const scanners = rest.length > 0 ? rest : ['betterleaks'];
    const unknown = scanners.find((name) => !known.includes(name));
    if (unknown) throw new Error(`unknown scanner ${unknown}`);

    const texts = textsOf(mode, path);
    base = mkdtempSync(join(tmpdir(), 'olmcp-text-'));
    const folder = join(base, 'texts');
    mkdirSync(folder);
    texts.forEach(({ name, text }, index) =>
      piecesOf(text).forEach((piece, part) => writeFileSync(join(folder, copyName(name, index, part)), piece)),
    );

    let total = 0;
    for (const scanner of scanners) {
      const findings = scan(scanner, folder, join(base, `${scanner}.json`));
      total += findings.length;
      for (const { File: file, RuleID: rule } of findings) {
        const name = texts[Number(/(\d+)-\d+\.(?:cs|txt)$/.exec(file)?.[1])]?.name ?? 'unknown file';
        // Quoted, so a name cannot start a line that the CI runner would obey.
        console.error(`${scanner}: ${rule} in ${JSON.stringify(name)}`);
      }
    }
    console.error(total > 0 ? `secrets found: ${total}` : `no secrets found in ${texts.length} texts`);
    return total > 0 ? 1 : 0;
  } catch (error) {
    console.error(`text scan could not run: ${error.message}`);
    return 2;
  } finally {
    if (base) rmSync(base, { recursive: true, force: true });
  }
}

// Anything but a plain import runs the check, so it cannot pass by doing nothing.
if (import.meta.main !== false) process.exitCode = run(...process.argv.slice(2));

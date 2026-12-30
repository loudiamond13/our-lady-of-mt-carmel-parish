// Checks the deploy package: its files, their names, its settings, and the secret scanners.
// Usage: node tools/gates/package-content.mjs <package folder> [betterleaks]
// Both scanners check, unless betterleaks is named to check alone (D-325).
// Exit codes: 0 clean, 1 findings, 2 the check could not run.
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { withoutComments } from './comments.mjs';
import { isKeyFile } from './key-files.mjs';
import { printable } from './package-age.mjs';
import { piecesOf, scan as scanFolder } from './scan-text.mjs';

const atTop = ['app/', 'database/', 'THIRD-PARTY-NOTICES.txt'];
const databaseScript = 'database/migrations.sql';
const needed = [
  'app/OLMCP.Server.exe',
  'app/OLMCP.Server.dll',
  'app/OLMCP.Server.deps.json',
  'app/coreclr.dll',
  'app/Microsoft.Data.SqlClient.dll',
  'app/appsettings.json',
  'app/web.config',
  'app/wwwroot/index.html',
  databaseScript,
  'THIRD-PARTY-NOTICES.txt',
];
const pageFolder = 'app/wwwroot/';
// Each is compared with one part of a path, in small letters.
const banned = [
  /^\.env(\..*)?$/,
  /\.(log|user)$/,
  /\.(map|bak|bacpac|dacpac|trn|mdf|ndf|ldf|dmp|kdbx|db|db3|sqlite|sqlite3)$/,
  /\.(db|sqlite)-(wal|shm)$/,
  /\.(zip|7z|rar|tar|tgz|bz2|xz|zst|lz4|cab|jar|war|nupkg)$/,
  /^\.npmrc$/,
  /^secrets\.json$/,
  /^appsettings\..+\.json$/,
  /msalruntime/,
  /^microsoft\.identity\.client\.nativeinterop\.dll$/,
  // The deploy keeps the host's folders of these names and its own offline page, at any depth.
  /^(\.vite|\.git|logs|keep)$/,
  /^app_offline\.htm$/,
];
// The publish step makes these copies of the files of the web page.
const compressedCopy = /\.(br|gz)$/i;
const trackedSettings = 'OLMCP.Server/appsettings.json';
const connectionStrings = /"connectionstrings(:[^"]*)?"\s*:/i;
// The lock is on when nothing is set (D-244), so the package brings no setting of it, nor of the site.
const lockSettings = /"(preview|site)(:[^"]*)?"\s*:/i;
// A variable or the start command of web.config could open it too, with or without a prefix such as ASPNETCORE_.
// The word "environment" alone names the environment. The tags of web.config go on with more letters.
const lockInWebConfig = /(?<![a-z])(preview|site)(__|:)|environment(?![a-z])/i;
const scanners = ['betterleaks', 'gitleaks'];
const hiddenFolders = ['logs', 'keep'];

// D-325: the Windows deploy machine has no gitleaks, so it names betterleaks. Nothing else can be named.
export function scannersFor(...choice) {
  if (choice.length === 0) return scanners;
  if (choice.length === 1 && choice[0] === 'betterleaks') return ['betterleaks'];
  throw new Error('the one scanner that can be named is betterleaks');
}

const isPageScript = (path) => path.startsWith(pageFolder) && /\.js$/i.test(path);

// IIS refuses every request for a segment on this list. A comment hides nothing.
function hides(webConfig, name) {
  const lists = withoutComments(webConfig).match(/<hiddenSegments>[\s\S]*?<\/hiddenSegments>/g) ?? [];
  return lists.some((list) => new RegExp(`<add\\s+segment="${name}"\\s*/>`, 'i').test(list));
}

// Paths start at the package folder and use forward slashes. A folder ends in one.
export function checkPaths(paths) {
  const findings = new Map();
  const add = (path, message) => findings.set(`${path} ${message}`, { path, message });
  const present = new Set(paths);

  for (const path of paths) {
    const parts = path.replace(/\/$/, '').split('/');
    const first = path.includes('/') ? `${parts[0]}/` : path;
    if (!atTop.includes(first)) add(parts[0], 'only app, database and THIRD-PARTY-NOTICES.txt may be at the top');
    const bad = parts.findIndex((part) => isKeyFile(part) || banned.some((pattern) => pattern.test(part.toLowerCase())));
    if (bad >= 0) add(parts.slice(0, bad + 1).join('/'), 'not allowed in the package');
    if (first === 'database/' && path !== 'database/' && path !== databaseScript) {
      add(`database/${parts[1]}`, 'only migrations.sql may be in database');
    }
    if (path.startsWith(pageFolder) && parts.at(-1).toLowerCase() === 'licenses.json') {
      add(path, 'not allowed in the package');
    }
    // A dump is a database backup.
    if (/\.sql$/i.test(path) && path !== databaseScript) add(path, 'not allowed in the package');
    if (compressedCopy.test(path)) {
      const original = path.replace(compressedCopy, '');
      if (!path.startsWith(pageFolder) || !present.has(original) || compressedCopy.test(original)) {
        add(path, 'only the copy of a file beside it in app/wwwroot may be compressed');
      }
    }
  }
  for (const name of needed) if (!present.has(name)) add(name, 'missing');
  if (!paths.some(isPageScript)) add('app/wwwroot', 'no .js file of the web page');
  return [...findings.values()];
}

// Every file and folder. A link is listed and not followed.
function walk(folder, base = '') {
  return readdirSync(join(folder, base), { withFileTypes: true }).flatMap((entry) => {
    const path = `${base}${entry.name}`;
    if (entry.isSymbolicLink()) return [{ path, link: true }];
    if (entry.isDirectory()) return [{ path: `${path}/` }, ...walk(folder, `${path}/`)];
    return [{ path, file: true }];
  });
}

function checkContent(root, folder, files) {
  const findings = [];
  const add = (path, message) => findings.push({ path, message });
  const read = (path) => readFileSync(join(folder, path));
  const isEmpty = (path) => statSync(join(folder, path)).size === 0;

  for (const path of files.filter((path) => needed.includes(path) && isEmpty(path))) add(path, 'empty');
  const scripts = files.filter(isPageScript);
  if (scripts.length > 0 && scripts.every(isEmpty)) add('app/wwwroot', 'every .js file of the web page is empty');

  const settings = 'app/appsettings.json';
  if (files.includes(settings) && !read(settings).equals(readFileSync(join(root, trackedSettings)))) {
    add(settings, `differs from the tracked ${trackedSettings}`);
  }
  for (const path of files.filter((path) => /(^|\/)appsettings[^/]*\.json$/i.test(path))) {
    const text = read(path).toString();
    if (connectionStrings.test(text)) add(path, 'holds connection strings');
    if (lockSettings.test(text)) add(path, 'holds a Preview or Site part');
  }
  for (const path of files.filter((path) => /(^|\/)web\.config$/i.test(path))) {
    const text = read(path).toString();
    for (const name of hiddenFolders.filter((name) => !hides(text, name))) add(path, `does not hide the folder ${name}`);
    if (lockInWebConfig.test(withoutComments(text))) add(path, 'sets a value that could open the lock');
  }
  return findings;
}

// The scanners skip some names and can miss a value in a long file, so each file is copied
// to a plain name in pieces. Zero bytes go, so that a text saved as UTF-16 is read too.
function copyForScan(folder, files, into) {
  files.forEach((path, index) => {
    const bytes = readFileSync(join(folder, path));
    // Neither scanner reads a compiled program.
    if (/\.(dll|exe)$/i.test(path) && bytes.subarray(0, 2).toString() === 'MZ') return;
    piecesOf(bytes.filter((byte) => byte !== 0)).forEach((piece, part) =>
      writeFileSync(join(into, `${index}-${part}.txt`), piece),
    );
  });
}

export function run(args, { root, scan = scanFolder, log = console.log, report = console.error }) {
  let work;
  try {
    const [named, ...choice] = args;
    if (!named) throw new Error('name the package folder');
    const chosen = scannersFor(...choice);
    const folder = resolve(named);
    const entries = existsSync(folder) ? walk(folder) : [];
    if (entries.length === 0) {
      report('the package folder is empty or missing');
      return 1;
    }
    const files = entries.filter((entry) => entry.file).map((entry) => entry.path);
    const lines = [
      ...checkPaths(entries.map((entry) => entry.path)),
      ...entries.filter((entry) => entry.link).map(({ path }) => ({ path, message: 'a link to another place' })),
      ...checkContent(root, folder, files),
    ].map(({ path, message }) => `${JSON.stringify(path)}: ${message}`);

    work = mkdtempSync(join(tmpdir(), 'olmcp-package-scan-'));
    const copies = join(work, 'texts');
    mkdirSync(copies);
    copyForScan(folder, files, copies);
    const found = new Set();
    for (const scanner of chosen) {
      for (const { File: file, RuleID: rule } of scan(scanner, copies, join(work, `${scanner}.json`))) {
        const path = files[Number(/(\d+)-\d+\.txt$/.exec(file)?.[1])] ?? 'unknown file';
        // The value and the line are never printed.
        found.add(`${scanner}: ${printable(rule)} in ${JSON.stringify(path)}`);
      }
    }

    for (const line of [...lines, ...found]) report(line);
    const total = lines.length + found.size;
    log(`checked ${files.length} files of the package: ${total} findings`);
    return total > 0 ? 1 : 0;
  } catch (error) {
    report(`package check could not run: ${error.message}`);
    return 2;
  } finally {
    if (work) rmSync(work, { recursive: true, force: true });
  }
}

// Anything but a plain import runs the check, so it cannot pass by doing nothing.
if (import.meta.main !== false) {
  process.exitCode = run(process.argv.slice(2), { root: fileURLToPath(new URL('../../', import.meta.url)) });
}

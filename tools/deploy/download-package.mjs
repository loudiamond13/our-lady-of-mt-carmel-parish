// Downloads the package of a commit of main, checks that it is the one CI made, unpacks it and
// checks its content. Nothing is built or changed (DEP-02, D-300).
// Usage: node tools/deploy/download-package.mjs <new folder> [betterleaks], with the full commit id in
// DEPLOY_COMMIT. Both secret scanners check, unless betterleaks is named to check alone (D-325).
// Exit codes: 0 ready, 1 refused, 2 could not run or could not read.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { closeSync, existsSync, mkdtempSync, openSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { run as checkContent, scannersFor } from '../gates/package-content.mjs';
import { ghClient, originRepo, readOrigin } from '../repo-settings/repo-settings.mjs';
import { failed, findPackage, Refused } from './find-package.mjs';

// Windows has its own PowerShell, and the Linux machines of GitHub have pwsh.
const shell = process.platform === 'win32' ? 'powershell.exe' : 'pwsh';
const unpackCommand =
  "$ErrorActionPreference = 'Stop'; $ProgressPreference = 'SilentlyContinue'; " +
  'Expand-Archive -LiteralPath $env:OLMCP_ZIP -DestinationPath $env:OLMCP_FOLDER';

// The zip goes straight into a file, because it is too large to pass through ghClient.
function download(execute, { repo, id, zip, work }) {
  const out = openSync(zip, 'wx');
  let result;
  try {
    result = execute('gh', ['api', '--hostname', 'github.com', `repos/${repo}/actions/artifacts/${id}/zip`], {
      // A new folder, because Windows looks for gh in the starting folder first.
      cwd: work,
      encoding: 'utf8',
      stdio: ['ignore', out, 'pipe'],
      timeout: 600_000,
    });
  } finally {
    closeSync(out);
  }
  if (result.error?.code === 'ETIMEDOUT') throw new Error('the download took too long');
  if (result.error || result.status !== 0) {
    // The rest of the message can hold a signed address, so only the number is shown.
    const number = /\(HTTP \d{3}\)/.exec(result.stderr ?? '')?.[0];
    throw new Error(['the package could not be downloaded', number].filter(Boolean).join(' '));
  }
  if (statSync(zip).size === 0) throw new Error('the download of the package is empty');
}

// The names in the list at the end of the zip, which is the list that is unpacked.
function namesIn(bytes) {
  const unreadable = () => {
    throw new Refused('The package is not a zip that this script can read.');
  };
  const end = bytes.lastIndexOf(Buffer.from('504b0506', 'hex'));
  if (end < 0 || end + 22 > bytes.length) unreadable();
  const count = bytes.readUInt16LE(end + 10);
  let at = bytes.readUInt32LE(end + 16);
  if (at + bytes.readUInt32LE(end + 12) !== end) unreadable();
  const names = [];
  while (at < end) {
    if (at + 46 > end || bytes.readUInt32LE(at) !== 0x02014b50) unreadable();
    const name = at + 46 + bytes.readUInt16LE(at + 28);
    names.push(bytes.toString('utf8', at + 46, name));
    at = name + bytes.readUInt16LE(at + 30) + bytes.readUInt16LE(at + 32);
  }
  if (at !== end || names.length !== count) unreadable();
  return names;
}

// A drive, a stream, a start at the root, or a part of dots and spaces only, such as "..".
const leaves = (name) => /^[\\/]|:/.test(name) || name.split(/[\\/]/).some((part) => /^[. ]+$/.test(part));

function checkZip(zip, digest) {
  const bytes = readFileSync(zip);
  if (`sha256:${createHash('sha256').update(bytes).digest('hex')}` !== digest) {
    throw new Refused('The downloaded package is not the one that CI made: its digest differs.');
  }
  if (namesIn(bytes).some(leaves)) throw new Refused('The package holds a path that leaves its folder.');
}

function unpack(execute, { zip, into, work }) {
  // With the module paths of a newer PowerShell, the one of Windows may not find its own commands.
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^psmodulepath$/i.test(key)));
  const result = execute(shell, ['-NoProfile', '-NonInteractive', '-Command', unpackCommand], {
    cwd: work,
    env: { ...env, OLMCP_ZIP: zip, OLMCP_FOLDER: into },
    encoding: 'utf8',
    stdio: ['ignore', 'ignore', 'pipe'],
    timeout: 300_000,
  });
  if (result.error || result.status !== 0) throw new Error('the package could not be unpacked');
}

function sizeOf(folder) {
  const files = readdirSync(folder, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile());
  const bytes = files.reduce((sum, entry) => sum + statSync(join(entry.parentPath, entry.name)).size, 0);
  return `${files.length} files, ${bytes} bytes`;
}

// Anything that is already there would be sent to the host with the package.
function newFolder(folder) {
  const into = resolve(folder ?? '');
  const isFree = !existsSync(into) || (statSync(into).isDirectory() && readdirSync(into).length === 0);
  if (!folder || !isFree) throw new Error('name one new or empty folder for the package');
  return into;
}

export function run(args, { commit, origin, gh, execute, root, scan, log, error }) {
  let work;
  // Set while the folder may hold something that has not passed every check.
  let unproven;
  try {
    const [folder, ...choice] = args;
    const into = newFolder(folder);
    // A wrong choice stops before anything is downloaded.
    scannersFor(...choice);
    const repo = originRepo(origin());
    const { id, digest } = findPackage(gh, repo, commit);
    work = mkdtempSync(join(tmpdir(), 'olmcp-deploy-'));
    const zip = join(work, 'package.zip');
    download(execute, { repo, id, zip, work });
    checkZip(zip, digest);
    unproven = into;
    unpack(execute, { zip, into, work });
    const status = checkContent([into, ...choice], { root, scan, log: () => {}, report: error });
    if (status === 1) throw new Refused('The content check refused the package.');
    if (status !== 0) throw new Error('the content check could not run');
    unproven = undefined;
    log(`the package is ready: ${sizeOf(into)}`);
    return 0;
  } catch (problem) {
    return failed(problem, error);
  } finally {
    if (unproven) rmSync(unproven, { recursive: true, force: true });
    if (work) rmSync(work, { recursive: true, force: true });
  }
}

// Anything but a plain import runs the script, so it cannot pass by doing nothing.
if (import.meta.main !== false) {
  const folder = fileURLToPath(new URL('.', import.meta.url));
  process.exitCode = run(process.argv.slice(2), {
    commit: process.env.DEPLOY_COMMIT,
    origin: () => readOrigin(folder),
    gh: ghClient(spawnSync),
    execute: spawnSync,
    root: fileURLToPath(new URL('../../', import.meta.url)),
    log: console.log,
    error: console.error,
  });
}

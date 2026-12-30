// Starts Web Deploy and keeps it quiet: the log is public, and its output names the host (DEP-09).
// Every call takes the target first: { host: { server, site, user, password } } or { folder }.
// Nothing is printed here. An error holds our own words and, at most, a code from a fixed list.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const keepList = JSON.parse(readFileSync(new URL('./keep-list.json', import.meta.url), 'utf8'));
const offlinePage = 'app_offline.htm';
const mustStay = [...keepList, offlinePage].map((name) => name.toLowerCase());
// D-314: a normal update replaces the hashed web files and their two packed copies, which stays
// well below half the files of the new package. More than that looks like a mistake.
const mostRemoved = 0.5;
const notThere = 'FileOrFolderNotFound';
// Web Deploy's own names for what went wrong. Only a name on this list is ever shown.
const knownCodes = [
  'ERROR_CERTIFICATE_VALIDATION_FAILED',
  'ERROR_COULD_NOT_CONNECT_TO_REMOTESVC',
  'ERROR_DESTINATION_NOT_REACHABLE',
  'ERROR_USER_UNAUTHORIZED',
  'ERROR_USER_NOT_ADMIN',
  'ERROR_SITE_DOES_NOT_EXIST',
  'ERROR_INSUFFICIENT_ACCESS_TO_SITE_FOLDER',
  'ERROR_FILE_IN_USE',
  notThere,
];
// SIGBREAK is Ctrl+Break on Windows.
const stopSignals = ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK'];

export class WebDeployError extends Error {
  constructor(message, code) {
    super(message);
    this.code = code;
  }
}

const escapeRule = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const folderRules = keepList.map((name) => `-skip:Directory="\\\\${escapeRule(name)}$"`);
const offlineRule = `-skip:File="${escapeRule(offlinePage)}$"`;
// A call that puts or removes the offline page cannot skip it, or it would do nothing.
const rulesFor = (name) => (name.toLowerCase() === offlinePage ? folderRules : [...folderRules, offlineRule]);

const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' };
const escaped = (value) => value.replace(/[&<>"']/g, (sign) => entities[sign]);

// A value that goes on the command line is put in quotes, so it may hold none.
function onCommandLine(value, name) {
  if (/["\x00-\x1f]/.test(value)) throw new WebDeployError(`${name} holds a quote mark or a line break.`);
  return value;
}

// Where things go, and for the host the content of the login file.
function targetOf(target) {
  const { host, folder } = target ?? {};
  if ((host === undefined) === (folder === undefined)) {
    throw new WebDeployError('Name one target: the host or a folder.');
  }
  if (folder !== undefined) return { base: resolve(onCommandLine(folder, 'A folder name')) };

  for (const key of ['server', 'site', 'user', 'password']) {
    const setting = `HOST_${key.toUpperCase()}`;
    if (!host?.[key]?.trim()) throw new WebDeployError(`${setting} is not set.`);
    if (/[\x00-\x1f]/.test(host[key])) throw new WebDeployError(`${setting} holds a line break.`);
  }
  // The site is also the destination path, so it is on the command line.
  onCommandLine(host.site, 'HOST_SITE');
  const values = {
    publishMethod: 'MSDeploy',
    publishUrl: host.server,
    msdeploySite: host.site,
    userName: host.user,
    userPWD: host.password,
  };
  const attributes = Object.entries(values).map(([name, value]) => `${name}="${escaped(value)}"`);
  return { base: host.site, profile: `<publishProfile ${attributes.join(' ')} />`, isHost: true };
}

function pathIn({ base, isHost }, name) {
  if (!name) return base;
  return isHost ? `${base}/${name}` : join(base, name);
}

const changeLine = /^Info: (Adding|Updating|Deleting) ([^(]+) \((.*)\)\.?\s*$/;

function changesIn(text) {
  return text
    .split(/\r?\n/)
    .map((line) => changeLine.exec(line))
    .filter(Boolean)
    .map(([, action, kind, path]) => ({ action, kind, path }));
}

// A call for one file also lists lines about the path itself. A kind not named here counts as a file.
const notAFile = /dir|contentPath$|^virtual path$/i;
const isFile = ({ kind }) => !notAFile.test(kind);

function counts(changes) {
  const of = (action) => changes.filter((change) => change.action === action && isFile(change)).length;
  return { added: of('Adding'), changed: of('Updating'), removed: of('Deleting') };
}

// One run of the program. All it says stays in memory, within a limit of time and size.
function execute({ start, program, limit }, args) {
  let stop = () => {};
  const done = new Promise((ended, failed) => {
    let child;
    try {
      // The program's own path holds spaces, and nothing else puts quotes around it.
      const options = { argv0: `"${program}"`, windowsVerbatimArguments: true, windowsHide: true };
      child = start(program, args, { ...options, stdio: ['ignore', 'pipe', 'pipe'] });
    } catch {
      // The error of the system holds the path and the command line.
      failed(new WebDeployError('Web Deploy could not be started.'));
      return;
    }
    const output = [];
    const errors = [];
    let size = 0;
    let why;
    stop = (reason) => {
      if (why) return;
      why = reason;
      child.kill();
    };
    const keep = (into) => (part) => {
      if (why) return;
      size += part.length;
      if (size > limit.size) stop('Web Deploy wrote too much.');
      else into.push(part);
    };
    const timer = setTimeout(() => stop('Web Deploy took too long.'), limit.time);
    child.stdout.on('data', keep(output));
    child.stderr.on('data', keep(errors));
    child.on('error', () => (why ??= 'Web Deploy could not be started.'));
    child.on('close', (code) => {
      clearTimeout(timer);
      if (why) failed(new WebDeployError(why));
      else ended({ code, output: Buffer.concat(output).toString(), errors: Buffer.concat(errors).toString() });
    });
  });
  return { done, stop: (reason) => stop(reason) };
}

// Runs one call. `build` gets what to put behind the path on the target's side.
async function call(parts, where, name, build) {
  if (!parts.exists(parts.program)) throw new WebDeployError('Web Deploy is not on this machine.');

  let folder;
  let file;
  let running;
  const onSignal = () => {
    running?.stop('Web Deploy was stopped by a signal.');
    // At once, because whoever sent the signal may not wait. A file still open goes at the end.
    try {
      if (file) rmSync(file, { force: true });
    } catch {
      // Removed below.
    }
  };
  for (const signal of stopSignals) parts.signals.on(signal, onSignal);
  try {
    let login = '';
    if (where.profile) {
      folder = mkdtempSync(join(tmpdir(), 'olmcp-web-deploy-'));
      file = join(folder, 'host.PublishSettings');
      writeFileSync(file, where.profile, { mode: 0o600 });
      login = `,publishSettings="${file}"`;
    }
    running = execute(parts, [...build(login), '-useChecksum', ...rulesFor(name)]);
    const { code, output, errors } = await running.done;
    if (code === 0) return output;
    const said = `${output}\n${errors}`;
    const codes = knownCodes.filter((known) => new RegExp(`\\b${known}\\b`).test(said));
    const [first] = codes;
    const failure = new WebDeployError(first ? `Web Deploy failed (${first}).` : 'Web Deploy failed.', first);
    failure.onlyNotThere = codes.length === 1 && first === notThere;
    throw failure;
  } finally {
    for (const signal of stopSignals) parts.signals.off(signal, onSignal);
    if (folder) rmSync(folder, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 });
  }
}

const totalsLine = /^Total changes: \d+ \(\d+ added, (\d+) deleted, \d+ updated\b/;

// Throws unless every removal that the program counts can be seen.
function readListing(listing) {
  const lines = typeof listing === 'string' ? listing.split(/\r?\n/) : [];
  const totals = lines.map((line) => totalsLine.exec(line)).filter(Boolean);
  const changes = changesIn(lines.join('\n'));
  const removals = changes.filter((change) => change.action === 'Deleting');
  const unknown = lines.some((line) => line.startsWith('Info: Deleting') && !changeLine.test(line));
  if (totals.length !== 1 || unknown || removals.length < Number(totals[0][1])) {
    throw new WebDeployError('The dry listing could not be read.');
  }
  return { changes, removals };
}

const isKept = ({ path }) => path.split(/[\\/]+/).some((part) => mustStay.includes(part.toLowerCase()));

// Judges a dry listing before anything is changed (D-257, D-305). `packageFiles` is the number of
// files in the new package. Gives the numbers of files, or throws.
export function judgeListing(listing, packageFiles) {
  if (!Number.isSafeInteger(packageFiles) || packageFiles < 1) {
    throw new WebDeployError('The number of files of the new package is missing.');
  }
  const { changes, removals } = readListing(listing);
  if (removals.some(isKept)) throw new WebDeployError('The dry listing removes something that must stay.');
  const numbers = counts(changes);
  if (numbers.removed > packageFiles * mostRemoved) {
    const told = `The dry listing removes ${numbers.removed} files, too many for a package of ${packageFiles}.`;
    throw new WebDeployError(told);
  }
  return numbers;
}

const machine = {
  program: join(process.env.ProgramFiles ?? 'C:\\Program Files', 'IIS', 'Microsoft Web Deploy V3', 'msdeploy.exe'),
  exists: existsSync,
  start: (program, args, options) => spawn(program, args, options),
  signals: process,
  // For one call.
  limit: { time: 600_000, size: 16 * 1024 * 1024 },
};

export function webDeploy(replaced = {}) {
  const parts = { ...machine, ...replaced };
  const local = (path) => `-source:contentPath="${onCommandLine(resolve(path), 'A folder name')}"`;

  // `name` is the path inside the site folder, and empty for the folder itself.
  async function send(target, source, name, more) {
    const where = targetOf(target);
    const from = local(source);
    return call(parts, where, name, (login) => [
      '-verb:sync',
      from,
      `-dest:contentPath="${pathIn(where, name)}"${login}`,
      ...more,
    ]);
  }

  return {
    installed: () => parts.exists(parts.program),

    // One file up, as `name` in the site folder.
    async put(target, file, name) {
      return counts(changesIn(await send(target, file, name, [])));
    },

    // One file down. The offline page may be gone already.
    async remove(target, name) {
      const where = targetOf(target);
      try {
        const output = await call(parts, where, name, (login) => [
          '-verb:delete',
          `-dest:contentPath="${pathIn(where, name)}"${login}`,
        ]);
        return counts(changesIn(output));
      } catch (error) {
        if (name === offlinePage && error.onlyNotThere) return counts([]);
        throw error;
      }
    },

    // What a sync would do, without doing it. The text names paths, so it is only for judgeListing.
    async list(target, source, name = '') {
      return send(target, source, name, ['-whatif']);
    },

    async sync(target, folder) {
      return counts(changesIn(await send(target, folder, '', [])));
    },

    // Reads the one file and changes nothing.
    async has(target, name) {
      const where = targetOf(target);
      try {
        await call(parts, where, name, (login) => [
          '-verb:dump',
          `-source:contentPath="${pathIn(where, name)}"${login}`,
        ]);
        return true;
      } catch (error) {
        if (error.onlyNotThere) return false;
        throw error;
      }
    },
  };
}

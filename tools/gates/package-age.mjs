// Fails when a locked package or .NET tool was published less than 15 full days ago.
// Exit codes: 0 all old enough or excepted, 1 findings, 2 the check could not run.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const clientLock = 'olmcp.client/package-lock.json';
export const exceptionList = 'tools/gates/package-exceptions.json';
const toolList = '.config/dotnet-tools.json';
export const clientProject = 'olmcp.client/olmcp.client.esproj';
export const serverProjects = ['OLMCP.Server/OLMCP.Server.csproj', 'OLMCP.Server.Tests/OLMCP.Server.Tests.csproj'];
export const lockOf = (project) => `${dirname(project)}/packages.lock.json`;
const serverLocks = serverProjects.map(lockOf);

const packageFile =
  /(^|\/)([^/]+\.[a-z]*proj|packages\.lock\.json|packages\.config|dotnet-tools\.json|package\.json|package-lock\.json|npm-shrinkwrap\.json|yarn\.lock|pnpm-lock\.yaml|bun\.lockb?)$/i;
const checkedFiles = [...serverProjects, ...serverLocks, clientProject, clientLock, 'olmcp.client/package.json', toolList];

const day = 24 * 60 * 60 * 1000;
const minimumAge = 15 * day;
const attempts = 3;
const parallel = 8;
const clientName = 'package-age-check';

const systems = ['npm', 'nuget', 'dotnet-tool', 'msbuild-sdk'];
const kinds = ['license', 'age'];
const fields = ['system', 'name', 'version', 'kind', 'reason', 'ruling'];
const exactVersion = /^\d+(\.\d+){2,3}(-[0-9A-Za-z-]+(\.[0-9A-Za-z-]+)*)?$/;
const exactName = /^(@[\w.~-]+\/)?[\w.~-]+$/;
export const rulingForm = /^D-\d{2,3}$/;

export function parseExceptions(text) {
  const list = JSON.parse(text);
  if (!Array.isArray(list)) throw new Error(`${exceptionList} must be a list`);
  list.forEach((entry, index) => {
    const refuse = (why) => {
      throw new Error(`${exceptionList} entry ${index + 1}: ${why}`);
    };
    for (const field of fields) {
      if (typeof entry?.[field] !== 'string' || entry[field].trim() === '') refuse(`no ${field}`);
    }
    if (!systems.includes(entry.system)) refuse('unknown system');
    if (!kinds.includes(entry.kind)) refuse('unknown kind');
    if (!exactName.test(entry.name)) refuse('the name must be one package');
    if (!exactVersion.test(entry.version)) refuse('the version must be one exact version');
    if (!rulingForm.test(entry.ruling)) refuse('the ruling must look like D-12 or D-133');
  });
  return list;
}

// NuGet names match in any letter case, all others as written.
const identity = ({ system, name, version }) =>
  `${system} ${system === 'nuget' || system === 'dotnet-tool' ? name.toLowerCase() : name} ${version}`;

export const findException = (exceptions, pkg, kind) =>
  exceptions.find((entry) => entry.kind === kind && identity(entry) === identity(pkg));

// Text from a lock file must not act as a command in a CI log.
export const printable = (text) => String(text).replace(/[\p{Cc}\p{Zl}\p{Zp}]/gu, '?');

export const label = ({ system, name, version }) => printable(`${system} ${name} ${version}`);

const compare = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

export const byPackage = (a, b) =>
  compare(a.system, b.system) ||
  compare(a.name.toLowerCase(), b.name.toLowerCase()) ||
  String(a.version).localeCompare(String(b.version), 'en', { numeric: true });

export function parseJson(text, path) {
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`${path} is not JSON`);
  }
}

const listFiles = (root, ...options) =>
  execFileSync('git', ['-C', root, 'ls-files', '-z', ...options], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    maxBuffer: 64 * 1024 * 1024,
  }).split('\0');

export const trackedFiles = (root) => new Set(listFiles(root));

// Tracked files and new ones that git does not ignore.
export const projectFiles = (root) =>
  listFiles(root, '--cached', '--others', '--exclude-standard').filter(
    (path) => path !== '' && existsSync(join(root, path)),
  );

// The checks read fixed lists, so a file outside them would go unchecked.
export function refuseUnlisted(root) {
  const unlisted = projectFiles(root).filter((path) => packageFile.test(path) && !checkedFiles.includes(path));
  if (unlisted.length > 0) {
    throw new Error(`${unlisted.map(printable).join(', ')} is not on the list of checked files in package-age.mjs`);
  }
}

// Undefined only for an optional file that is neither on disk nor tracked.
export function readProjectFile(root, path, tracked, required = false) {
  const full = join(root, path);
  if (existsSync(full)) return readFileSync(full, 'utf8');
  if (required || tracked.has(path)) throw new Error(`${path} is missing`);
  return undefined;
}

export function npmPackages(lock) {
  if (lock?.lockfileVersion !== 3 || typeof lock.packages !== 'object') {
    throw new Error(`${clientLock} is not a version 3 lock file`);
  }
  // The client itself and folders inside it, not installed packages.
  const ownFolder = (path) => !/(^|\/)(node_modules|\.\.)(\/|$)|^([A-Za-z]:|\/)/.test(path);
  return Object.entries(lock.packages)
    .filter(([path, entry]) => !ownFolder(path) && !(entry.link && ownFolder(entry.resolved ?? '..')))
    .map(([path, entry]) => ({
      system: 'npm',
      name: entry.name ?? path.split('node_modules/').at(-1),
      version: entry.version ?? '(no version)',
      license: entry.license,
      path,
      optional: entry.optional === true,
      resolved: entry.resolved,
    }));
}

export const nugetPackages = (lock, path) =>
  Object.values(lock?.dependencies ?? {})
    .flatMap((target) => Object.entries(target))
    .filter(([, entry]) => entry.type !== 'Project')
    .map(([name, entry]) => {
      if (!entry.resolved) throw new Error(`${path} has no version for ${printable(name)}`);
      return { system: 'nuget', name, version: entry.resolved };
    });

const toolPackages = (manifest, path) =>
  Object.entries(manifest?.tools ?? {}).map(([name, tool]) => {
    if (!tool.version) throw new Error(`${path} has no version for ${printable(name)}`);
    return { system: 'dotnet-tool', name, version: tool.version };
  });

// The age is judged by name and version, so npm has to download exactly that.
const fromElsewhere = ({ system, name, version, resolved }) =>
  system === 'npm' &&
  (version === '(no version)' ||
    (resolved !== undefined &&
      resolved !== `https://registry.npmjs.org/${name}/-/${name.split('/').at(-1)}-${version}.tgz`));

const npmAddress = (name) => `https://registry.npmjs.org/${encodeURIComponent(name).replace(/^%40/, '@')}`;

const nugetAddress = (name, version) =>
  `https://api.nuget.org/v3/registration5-gz-semver2/${encodeURIComponent(name.toLowerCase())}/${encodeURIComponent(version.toLowerCase())}.json`;

const sleep = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

// Three tries, then an error. Undefined when the registry does not know the address.
export async function readRegistry(url, { fetch = globalThis.fetch, wait = sleep, registry, what }) {
  let reason;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: { 'user-agent': clientName, accept: 'application/json' },
        signal: AbortSignal.timeout(30_000),
      });
      if (response.status === 404) return undefined;
      if (response.ok) return await response.json();
      reason = `HTTP ${response.status}`;
    } catch (error) {
      reason = error.cause?.code ?? error.name;
    }
    if (attempt < attempts) await wait(attempt * 1000);
  }
  throw new Error(`the ${registry} did not answer for ${printable(what)} (${reason})`);
}

export function registryDates({ fetch, wait } = {}) {
  const npmTimes = new Map();
  const read = (url, registry, what) => readRegistry(url, { fetch, wait, registry, what });

  return async ({ system, name, version }) => {
    if (system !== 'npm') {
      return (await read(nugetAddress(name, version), 'nuget.org registry', `${name} ${version}`))?.published;
    }
    if (!npmTimes.has(name)) {
      npmTimes.set(
        name,
        read(npmAddress(name), 'npm registry', name).then((document) => document?.time),
      );
    }
    return (await npmTimes.get(name))?.[version];
  };
}

async function inParallel(items, work) {
  const results = [];
  let next = 0;
  let stopped = false;
  const worker = async () => {
    while (!stopped && next < items.length) {
      const at = next;
      next += 1;
      try {
        results[at] = await work(items[at]);
      } catch (error) {
        stopped = true;
        throw error;
      }
    }
  };
  await Promise.all(Array.from({ length: parallel }, worker));
  return results;
}

const unique = (packages) => [
  ...new Map(packages.map((pkg) => [`${identity(pkg)} ${fromElsewhere(pkg)}`, pkg])).values(),
];

const instant = (milliseconds) => new Date(Math.ceil(milliseconds / 1000) * 1000).toISOString().replace('.000Z', 'Z');

export async function checkAges({ packages, exceptions, now, fetchDate }) {
  const judged = await inParallel(unique(packages), async (pkg) => {
    if (fromElsewhere(pkg)) {
      return { ...pkg, why: 'not from the npm registry address for this version' };
    }
    const published = Date.parse((await fetchDate(pkg)) ?? '');
    // nuget.org gives hidden packages the year 1900.
    if (Number.isNaN(published) || new Date(published).getUTCFullYear() <= 1900) {
      return { ...pkg, why: 'no publish date found' };
    }
    const age = now - published;
    if (age >= minimumAge) return undefined;
    const why =
      `published ${instant(published)}, ${Math.floor(age / day)} days ${Math.floor((age % day) / (day / 24))} hours old, ` +
      `15 days are up at ${instant(published + minimumAge)}`;
    const exception = findException(exceptions, pkg, 'age');
    return exception ? { ...pkg, why, ruling: exception.ruling } : { ...pkg, why };
  });
  const young = judged.filter(Boolean).sort(byPackage);
  return { failures: young.filter((pkg) => !pkg.ruling), excepted: young.filter((pkg) => pkg.ruling) };
}

export async function run({ root, now = Date.now(), fetch, wait, log = console.log, report = console.error }) {
  try {
    const exceptions = parseExceptions(readProjectFile(root, exceptionList, new Set(), true));
    refuseUnlisted(root);
    const tracked = trackedFiles(root);
    const sources = [
      ...serverLocks.map((path) => ({ path, packagesOf: nugetPackages, required: true })),
      { path: clientLock, packagesOf: npmPackages },
      { path: toolList, packagesOf: toolPackages },
    ];
    const all = [];
    for (const { path, packagesOf, required } of sources) {
      const text = readProjectFile(root, path, tracked, required);
      if (text === undefined) {
        log(`${path}: not on disk, not checked`);
        continue;
      }
      const packages = packagesOf(parseJson(text, path), path);
      if (packages.length === 0) throw new Error(`${path} has no packages`);
      const count = unique(packages).length;
      log(`${path}: ${count} ${count === 1 ? 'package' : 'packages'}`);
      all.push(...packages);
    }

    const fetchDate = registryDates({ fetch, wait });
    const { failures, excepted } = await checkAges({ packages: all, exceptions, now, fetchDate });
    for (const pkg of excepted) log(`exception: ${label(pkg)}: ${pkg.why} (${pkg.ruling})`);
    for (const pkg of failures) report(`${label(pkg)}: ${pkg.why}`);
    log(`checked ${unique(all).length} packages: ${failures.length} failed, ${excepted.length} excepted`);
    return failures.length > 0 ? 1 : 0;
  } catch (error) {
    report(`package age check could not run: ${error.message}`);
    return 2;
  }
}

// Anything but a plain import runs the check, so it cannot pass by doing nothing.
if (import.meta.main !== false) {
  process.exitCode = await run({ root: fileURLToPath(new URL('../../', import.meta.url)) });
}

// Fails when a .NET runtime pack of a self-contained publish has a license that is
// not allowed, is under 15 days old or is on NuGet's list of known holes (D-90).
// No lock file lists these packs. A restore must run first.
// Exit codes: 0 clean, 1 findings, 2 the check could not run.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { withoutComments } from './comments.mjs';
import { licenseAllowed } from './licenses.mjs';
import {
  checkAges,
  exceptionList,
  findException,
  label,
  parseExceptions,
  parseJson,
  printable,
  readProjectFile,
  readRegistry,
  registryDates,
} from './package-age.mjs';

const assetsFile = 'OLMCP.Server/obj/project.assets.json';
const framework = 'net10.0';
const nugetHost = 'https://api.nuget.org/';
const advisoryIndex = `${nugetHost}v3/vulnerabilities/index.json`;

// No ".." and no slash: the name becomes part of a file path and of an address.
const packName = /^[A-Za-z0-9_-]+(\.[A-Za-z0-9_-]+)*$/;
const versionForm = /^(\d+(?:\.\d+){2,3})(-[0-9A-Za-z-]+(\.[0-9A-Za-z-]+)*)?$/;

function versionOf(text) {
  const match = typeof text === 'string' ? versionForm.exec(text) : null;
  if (!match) return undefined;
  return { numbers: match[1].split('.').map(Number), preview: match[2] !== undefined };
}

export function packsOf(assets) {
  const list = assets?.project?.frameworks?.[framework]?.downloadDependencies;
  if (!Array.isArray(list) || list.length === 0) throw new Error(`${assetsFile} names no runtime packs`);
  const packs = list.map(({ name, version }) => {
    if (typeof name !== 'string' || !packName.test(name)) {
      throw new Error(`${assetsFile} has a pack name that is not allowed: ${printable(name)}`);
    }
    const [, low, high] = /^\[([^,\s]+), ([^,\s]+)\]$/.exec(version) ?? [];
    if (low !== high || !versionOf(low)) {
      throw new Error(`${assetsFile} does not name one exact version for ${name}: ${printable(version)}`);
    }
    return { system: 'nuget', name, version: low };
  });
  if (!packs.some(({ name }) => name.startsWith('Microsoft.NETCore.App.Runtime.'))) {
    throw new Error(`the .NET runtime pack is missing from ${assetsFile}`);
  }
  return packs;
}

function byNumbers(a, b) {
  for (let at = 0; at < 4; at += 1) {
    const difference = (a.numbers[at] ?? 0) - (b.numbers[at] ?? 0);
    if (difference !== 0) return Math.sign(difference);
  }
  return 0;
}

// A release against a range end. A preview sorts below the release with the same numbers.
const against = (release, end) => byNumbers(release, end) || (end.preview ? 1 : 0);

// The range forms of NuGet's advisory list. Any other text is an error.
export function inRange(version, range) {
  const release = versionOf(version);
  if (!release || release.preview) {
    throw new Error(`the version ${printable(version)} cannot be judged against an advisory`);
  }
  const unknown = () => {
    throw new Error(`the advisory range ${printable(range)} is not known`);
  };
  const end = (text) => versionOf(text) ?? unknown();
  if (typeof range !== 'string') unknown();

  const exact = /^\[([^,]+)\]$/.exec(range);
  if (exact) return against(release, end(exact[1])) === 0;

  const [, open, low, high, close] = /^([[(])([^,]*), ([^,]*)([\])])$/.exec(range) ?? unknown();
  // A side with no end must be open, and one side must have an end.
  if ((!low && open !== '(') || (!high && close !== ')') || (!low && !high)) unknown();
  const from = low ? end(low) : undefined;
  const to = high ? end(high) : undefined;
  if (from && to && byNumbers(from, to) > 0) unknown();

  const above = !from || against(release, from) > 0 || (open === '[' && against(release, from) === 0);
  const below = !to || against(release, to) < 0 || (close === ']' && against(release, to) === 0);
  return above && below;
}

// Never put the error of the file system in the message: it holds the full path.
function readRestored(path, what) {
  try {
    return readFileSync(path, 'utf8');
  } catch {
    throw new Error(`${what} is missing or cannot be read, run the restore first`);
  }
}

function nuspecOf(folders, { name, version }) {
  const id = name.toLowerCase();
  const paths = folders.map((folder) => join(folder, id, version.toLowerCase(), `${id}.nuspec`));
  return readRestored(paths.find(existsSync) ?? '', `the nuspec of ${name} ${version}`);
}

// The license expression of a nuspec, or why it has none.
function licenseOf(nuspec) {
  const xml = withoutComments(nuspec);
  const entries = [...xml.matchAll(/<license\s+type="([^"]*)"\s*>([^<]*)<\/license>/g)];
  if (entries.length !== 1) return { why: entries.length === 0 ? 'no license' : 'more than one license' };
  const [, type, text] = entries[0];
  if (type !== 'expression') return { why: 'a license file, not a license expression' };
  return { license: text.trim() };
}

// The advisories of each name, from every page of the list.
async function advisoriesOf(names, options) {
  const read = async (url, what) => {
    const body = await readRegistry(url, { ...options, registry: 'nuget.org advisory list', what });
    if (body === undefined) throw new Error(`${what} of the nuget.org advisory list was not found`);
    return body;
  };
  const unknown = () => {
    throw new Error('the nuget.org advisory list has an unknown shape');
  };

  const index = await read(advisoryIndex, 'the index');
  const isPage = (page) => typeof page?.['@id'] === 'string' && page['@id'].startsWith(nugetHost);
  if (!Array.isArray(index) || index.length === 0 || !index.every(isPage)) unknown();

  const wanted = new Map(names.map((name) => [name.toLowerCase(), []]));
  let listed = 0;
  for (const [at, page] of index.entries()) {
    const body = await read(page['@id'], `page ${at + 1}`);
    if (typeof body !== 'object' || body === null || Array.isArray(body)) unknown();
    for (const [name, entries] of Object.entries(body)) {
      if (!Array.isArray(entries) || !entries.every((entry) => typeof entry?.versions === 'string')) unknown();
      listed += 1;
      wanted.get(name.toLowerCase())?.push(...entries);
    }
  }
  if (listed === 0) throw new Error('the nuget.org advisory list is empty');
  return wanted;
}

const dayOf = (published) => {
  const time = Date.parse(published ?? '');
  return Number.isNaN(time) ? 'on an unknown date' : new Date(time).toISOString().slice(0, 10);
};

export async function run({ root, now = Date.now(), fetch, wait, log = console.log, report = console.error }) {
  try {
    const exceptions = parseExceptions(readProjectFile(root, exceptionList, new Set(), true));
    const assets = parseJson(readRestored(join(root, assetsFile), assetsFile), assetsFile);
    const folders = Object.keys(assets?.packageFolders ?? {});
    const packs = packsOf(assets).map((pack) => ({ ...pack, ...licenseOf(nuspecOf(folders, pack)) }));

    const fetchDate = registryDates({ fetch, wait });
    const dates = new Map();
    const ages = await checkAges({
      packages: packs,
      exceptions,
      now,
      fetchDate: async (pack) => {
        const published = await fetchDate(pack);
        dates.set(label(pack), published);
        return published;
      },
    });
    const advisories = await advisoriesOf(
      packs.map(({ name }) => name),
      { fetch, wait },
    );

    const failures = ages.failures.map((pack) => `${label(pack)}: ${pack.why}`);
    const excepted = ages.excepted.map((pack) => `${label(pack)}: ${pack.why} (${pack.ruling})`);
    for (const pack of packs) {
      if (!licenseAllowed(pack.license)) {
        const why = pack.why ?? `license ${printable(pack.license)} is not allowed`;
        const exception = findException(exceptions, pack, 'license');
        if (exception) excepted.push(`${label(pack)}: ${why} (${exception.ruling})`);
        else failures.push(`${label(pack)}: ${why}`);
      }
      // Several advisories can give the same range.
      for (const versions of new Set(advisories.get(pack.name.toLowerCase()).map((entry) => entry.versions))) {
        if (inRange(pack.version, versions)) {
          failures.push(`${label(pack)}: a known hole is listed for versions ${printable(versions)}`);
        }
      }
      log(`${label(pack)}: license ${printable(pack.license ?? 'unknown')}, published ${dayOf(dates.get(label(pack)))}`);
    }

    for (const line of excepted) log(`exception: ${line}`);
    for (const line of failures) report(line);
    log(`checked ${packs.length} runtime packs: ${failures.length} findings, ${excepted.length} excepted`);
    return failures.length > 0 ? 1 : 0;
  } catch (error) {
    report(`runtime pack check could not run: ${error.message}`);
    return 2;
  }
}

// Anything but a plain import runs the check, so it cannot pass by doing nothing.
if (import.meta.main !== false) {
  process.exitCode = await run({ root: fileURLToPath(new URL('../../', import.meta.url)) });
}

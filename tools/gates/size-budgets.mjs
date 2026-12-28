// Fails when the first-load JavaScript of the public site or the admin portal, compressed, is over its limit (TEST-07).
// Usage: node tools/gates/size-budgets.mjs <report build folder> <web folder>
// The list of files comes from the report build and from the scripts that index.html loads by itself,
// and their bytes from the web folder that ships.
// Exit codes: 0 within the limits, 1 findings, 2 the sizes cannot be judged.
import { readFileSync } from 'node:fs';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { gzipSync } from 'node:zlib';
import { printable } from './package-age.mjs';

// 1 KB is 1000 bytes (D-151).
const limits = { public: 150_000, admin: 250_000 };
const pageKey = 'index.html';
const adminFolder = 'src/modules/admin/';
const adminLayout = 'src/layouts/AdminLayout.tsx';
// What a first visit to each part loads, with the static imports of each, also when it loads on demand (D-262).
const startFiles = {
  public: [pageKey, 'src/modules/public/pages/HomePage.tsx'],
  admin: [pageKey, adminLayout, 'src/modules/admin/pages/DashboardPage.tsx'],
};
const isAdmin = (key) => key.startsWith(adminFolder) || key === adminLayout;

const isText = (value) => typeof value === 'string' && value !== '';

function chunkOf(manifest, key) {
  if (!Object.hasOwn(manifest, key)) throw new Error(`${printable(key)} is not in the manifest`);
  const { file, imports = [] } = manifest[key] ?? {};
  if (!isText(file) || !Array.isArray(imports) || !imports.every(isText)) {
    throw new Error(`${printable(key)} in the manifest has an unknown shape`);
  }
  return { file, imports };
}

// The files of an entry and of every static import. Parts that load later are left out.
export function firstLoad(manifest, entry) {
  // A set keeps one of each, and also visits what is added while it is walked.
  const keys = new Set([entry]);
  const files = new Set();
  for (const key of keys) {
    const { file, imports } = chunkOf(manifest, key);
    files.add(file);
    for (const name of imports) keys.add(name);
  }
  return [...files];
}

// White space as the HTML standard has it: tab, line feed, form feed, carriage return and space.
const tagStart = /<(script|link|base)(?=[\t\n\f\r />]|$)/gi;
// The end of a tag, or one attribute with its value in quotes, in single quotes or without quotes.
const nextPart =
  /[\t\n\f\r /]*(?:(>)|([^\t\n\f\r />=]+)(?:[\t\n\f\r ]*=[\t\n\f\r ]*(?:"([^"]*)"|'([^']*)'|([^\t\n\f\r >"'][^\t\n\f\r >]*)))?)/y;
// A made-up site, so that an address of another site shows.
const site = 'https://page.invalid';

function attributesOf(page, at, tag) {
  const part = new RegExp(nextPart);
  part.lastIndex = at;
  const attributes = new Map();
  for (;;) {
    const found = part.exec(page);
    if (!found) throw new Error(`a ${tag} tag of index.html cannot be read`);
    const [, end, name, double, single, bare] = found;
    if (end) return attributes;
    // As in a browser, the first one of a name counts.
    const key = name.toLowerCase();
    if (!attributes.has(key)) attributes.set(key, double ?? single ?? bare ?? '');
  }
}

function fileOf(address) {
  const refused = () => new Error(`index.html loads a file that cannot be judged: ${printable(address)}`);
  // An & could stand for any other character, and an address that parses alone names its own site.
  if (address.includes('&') || URL.canParse(address)) throw refused();
  const url = new URL(address, site);
  if (url.origin !== site) throw refused();
  try {
    return decodeURIComponent(url.pathname.slice(1));
  } catch {
    throw refused();
  }
}

function loadedBy(tag, attributes) {
  if (tag === 'script') return attributes.get('src');
  const rel = (attributes.get('rel') ?? '').toLowerCase().split(/[\t\n\f\r ]+/);
  const script = attributes.get('as')?.toLowerCase() === 'script';
  return rel.includes('modulepreload') || (rel.includes('preload') && script) ? attributes.get('href') : undefined;
}

// The files that the page loads by itself. Every place that looks like a tag is read, also in a comment.
function scriptsOfPage(page) {
  const files = [];
  for (const found of page.matchAll(tagStart)) {
    const tag = found[1].toLowerCase();
    if (tag === 'base') throw new Error('index.html has a base tag, which changes every address');
    const address = loadedBy(tag, attributesOf(page, found.index + found[0].length, tag));
    if (address !== undefined) files.push(fileOf(address));
  }
  return files;
}

function readPage(web) {
  try {
    return readFileSync(join(web, 'index.html'), 'utf8');
  } catch {
    throw new Error('index.html is not in the web folder');
  }
}

// Never put the error of the file system in a message: it holds the full path.
function readManifest(report) {
  let text;
  try {
    text = readFileSync(join(report, '.vite', 'manifest.json'), 'utf8');
  } catch {
    throw new Error('the manifest is missing or cannot be read, run the report build first');
  }
  let manifest;
  try {
    manifest = JSON.parse(text);
  } catch {
    throw new Error('the manifest is not valid JSON');
  }
  if (typeof manifest !== 'object' || manifest === null || Array.isArray(manifest)) {
    throw new Error('the manifest has an unknown shape');
  }
  return manifest;
}

function packedSize(web, file) {
  const path = resolve(web, file);
  const inside = relative(resolve(web), path);
  if (inside === '..' || inside.startsWith(`..${sep}`) || isAbsolute(inside)) {
    throw new Error(`${printable(file)} leaves the web folder`);
  }
  let content;
  try {
    content = readFileSync(path);
  } catch {
    throw new Error(`${printable(file)} is not in the web folder`);
  }
  return gzipSync(content).length;
}

export function checkSizes({ report, web }) {
  const manifest = readManifest(report);
  // The admin portal has no size until the first of its files is built.
  const pages = Object.keys(manifest).some(isAdmin) ? ['public', 'admin'] : ['public'];

  const sizes = pages.map((page) => {
    const starts = startFiles[page];
    for (const key of starts) {
      if (!Object.hasOwn(manifest, key)) throw new Error(`no ${key} entry in the manifest`);
    }
    const loaded = [...starts.flatMap((key) => firstLoad(manifest, key)), ...scriptsOfPage(readPage(web))];
    const files = [...new Set(loaded)];
    const bytes = files.reduce((sum, file) => sum + packedSize(web, file), 0);
    return { page, starts, files, bytes, limit: limits[page] };
  });

  const findings = sizes
    .filter(({ bytes, limit }) => bytes > limit)
    .map(({ page }) => `${page} first load is over the limit`);
  const named = Object.values(startFiles).flat();
  for (const [key, chunk] of Object.entries(manifest)) {
    if (chunk?.isEntry && !named.includes(key)) findings.push(`${printable(key)} is an entry that is not named`);
  }
  return { sizes, findings };
}

export function run(args, { log = console.log, report = console.error } = {}) {
  try {
    const [reportFolder, webFolder] = args;
    if (!reportFolder || !webFolder) throw new Error('give the report build folder and the web folder');
    const { sizes, findings } = checkSizes({ report: reportFolder, web: webFolder });
    for (const { page, starts, files, bytes, limit } of sizes) {
      // Rounded up to a tenth, so a size over the limit never prints as the limit.
      const size = (Math.ceil(bytes / 100) / 10).toFixed(1);
      const names = starts.join(', ');
      log(`${page} (${names}): ${size} KB of first-load JavaScript, limit ${limit / 1000} KB, files: ${files.length}`);
    }
    if (!sizes.some(({ page }) => page === 'admin')) {
      log('admin: not counted, no built file belongs to the admin portal');
    }
    for (const finding of findings) report(finding);
    return findings.length > 0 ? 1 : 0;
  } catch (error) {
    report(`size check could not run: ${error.message}`);
    return 2;
  }
}

// Anything but a plain import runs the check, so it cannot pass by doing nothing.
if (import.meta.main !== false) process.exitCode = run(process.argv.slice(2));

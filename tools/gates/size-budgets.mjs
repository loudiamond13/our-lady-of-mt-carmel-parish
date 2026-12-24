// Fails when the first-load JavaScript of a page, compressed, is over its limit (TEST-07).
// Usage: node tools/gates/size-budgets.mjs <report build folder> <web folder>
// The list of files comes from the report build, and their bytes from the web folder that ships.
// Exit codes: 0 within the limits, 1 findings, 2 the sizes cannot be judged.
import { readFileSync } from 'node:fs';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { gzipSync } from 'node:zlib';
import { printable } from './package-age.mjs';

// 1 KB is 1000 bytes (D-151).
const limits = { public: 150_000, admin: 250_000 };
const publicEntry = 'index.html';
// The manifest key of the admin portal's entry, when there is one.
export const adminEntry = null;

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

export function checkSizes({ report, web, admin = adminEntry }) {
  const manifest = readManifest(report);
  const pages = [{ page: 'public', entry: publicEntry }];
  if (admin !== null) pages.push({ page: 'admin', entry: admin });

  const sizes = pages.map(({ page, entry }) => {
    if (!Object.hasOwn(manifest, entry)) throw new Error(`no ${entry} entry in the manifest`);
    const files = firstLoad(manifest, entry);
    const bytes = files.reduce((sum, file) => sum + packedSize(web, file), 0);
    return { page, entry, files, bytes, limit: limits[page] };
  });

  const findings = sizes
    .filter(({ bytes, limit }) => bytes > limit)
    .map(({ page }) => `${page} first load is over the limit`);
  for (const [key, chunk] of Object.entries(manifest)) {
    if (admin === null && key.split('/').includes('admin')) {
      findings.push(`${printable(key)} is an admin page: name the admin entry`);
    }
    if (chunk?.isEntry && !pages.some(({ entry }) => entry === key)) {
      findings.push(`${printable(key)} is an entry that is not named`);
    }
  }
  return { sizes, findings };
}

export function run(args, { log = console.log, report = console.error } = {}) {
  try {
    const [reportFolder, webFolder] = args;
    if (!reportFolder || !webFolder) throw new Error('give the report build folder and the web folder');
    const { sizes, findings } = checkSizes({ report: reportFolder, web: webFolder });
    for (const { page, entry, files, bytes, limit } of sizes) {
      // Rounded up to a tenth, so a size over the limit never prints as the limit.
      const size = (Math.ceil(bytes / 100) / 10).toFixed(1);
      log(`${page} (${entry}): ${size} KB of first-load JavaScript, limit ${limit / 1000} KB, files: ${files.length}`);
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

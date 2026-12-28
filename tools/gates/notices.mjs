// Writes the notices file from what ships: the server packages and runtime packs of the published
// app, the client packages of the report build, the installed packages of a short fixed list, the
// kept notice of es-module-shims and the notice of esbuild.
// Usage: node tools/gates/notices.mjs <published folder> <client licenses.json> <output file>
// Exit codes: 0 written, 1 a package has no text or no allowed license, 2 it could not run.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { withoutComments } from './comments.mjs';
import { licenseAllowed } from './licenses.mjs';
import { byPackage, exceptionList, findException, parseExceptions, printable, readProjectFile } from './package-age.mjs';

const assetsFile = 'OLMCP.Server/obj/project.assets.json';
const depsFile = 'OLMCP.Server.deps.json';
// D-158, D-170: parts of these ship, and the build list names none. `end` closes a package's own license.
// D-05: the font files ship, and only the stylesheet imports them.
export const shippedTools = [
  { name: 'tailwindcss' },
  { name: 'vite', end: '# Licenses of bundled dependencies' },
  { name: 'rolldown' },
  { name: '@fontsource-variable/red-hat-display' },
  { name: '@fontsource-variable/red-hat-text' },
];
// D-170: Rolldown adds a preload helper to the client script, and it comes from es-module-shims. That
// package is not installed, so its notice is kept in license-texts. `rolldown` is the version whose
// helper was read: crates/rolldown_plugin_vite_module_preload_polyfill/src/module-preload-polyfill.js
// in its source. Read that file again before changing this version.
export const shims = { name: 'es-module-shims', version: '0.12.2', rolldown: '1.4.0' };
// D-186: esbuild is not installed. Rolldown ships its notice, as one part of a file between "---" lines.
const esbuildLine = 'Copyright (c) 2020 Evan Wallace';
// The licenses whose standard text stands in for a missing license file.
const standardTexts = { mit: 'MIT', 'apache-2.0': 'Apache-2.0' };

const licenseName = /^(licen[cs]e|copying)([-._].*)?$/i;
const noticeName = /^(third[-_ .]?party[-_ .]?)?notices?([-._].*)?$|\.rtf$/i;
// No slash and no "..": both become parts of a file path.
const packageName = /^[A-Za-z0-9_-]+(\.[A-Za-z0-9_-]+)*$/;
const packageVersion = /^\d+(\.\d+)*(-[0-9A-Za-z-]+(\.[0-9A-Za-z-]+)*)?$/;

// Every package and runtime pack of a published app.
export function serverPackages(deps) {
  const list = Object.entries(deps?.libraries ?? {})
    .filter(([, library]) => library?.type === 'package' || library?.type === 'runtimepack')
    .map(([key, { type }]) => {
      const [full, version = '', ...rest] = key.split('/');
      const name = type === 'runtimepack' ? full.replace(/^runtimepack\./, '') : full;
      if (rest.length > 0 || !packageName.test(name) || !packageVersion.test(version)) {
        throw new Error(`${depsFile} has a name that is not allowed: ${printable(key)}`);
      }
      return { name, version };
    });
  if (list.length === 0) throw new Error(`${depsFile} names no packages`);
  const hasRuntime = list.some(({ name }) => name.startsWith('Microsoft.NETCore.App.Runtime.'));
  if (!hasRuntime) throw new Error(`${depsFile} lists no runtime pack, so the .NET runtime is missing`);
  return list;
}

// License files are UTF-8, UTF-16 or the older Windows set.
function textOf(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}

const tidy = (text) => text.replace(/\r\n?/g, '\n').replace(/^(?:[ \t]*\n)+/, '').trimEnd();

// RTF groups that hold settings and not text.
const rtfSettings = ['fonttbl', 'colortbl', 'stylesheet', 'info', 'pict'];
const rtfWords = {
  par: '\n',
  line: '\n',
  sect: '\n',
  page: '\n',
  tab: '\t',
  lquote: '\u2018',
  rquote: '\u2019',
  ldblquote: '\u201c',
  rdblquote: '\u201d',
  bullet: '\u2022',
  endash: '\u2013',
  emdash: '\u2014',
};
// A control word, a byte, a control sign, a brace, a line break of the file or plain text.
const rtfPart = /\\([a-z]+)(-?\d+)? ?|\\'([0-9a-f]{2})|\\([^a-z])|([{}])|[\r\n]+|([^\\{}\r\n]+)/gi;

function plainFromRtf(rtf) {
  const groups = [];
  let group = { skip: false, fallback: 1 };
  // Characters that stand in for the last wide character, for readers that cannot show it.
  let pending = 0;
  let out = '';
  const add = (text) => {
    const drop = Math.min(pending, text.length);
    pending -= drop;
    if (!group.skip) out += text.slice(drop);
  };

  for (const [, word, number, hex, sign, brace, text] of rtf.matchAll(rtfPart)) {
    if (brace === '{') {
      groups.push(group);
      group = { ...group };
    } else if (brace === '}') {
      group = groups.pop() ?? group;
    } else if (word === 'u') {
      add(String.fromCharCode(Number(number) & 0xffff));
      pending = group.fallback;
    } else if (word === 'uc') {
      group.fallback = Number(number);
    } else if (word) {
      if (rtfSettings.includes(word)) group.skip = true;
      else if (rtfWords[word]) add(rtfWords[word]);
    } else if (hex) {
      add(new TextDecoder('windows-1252').decode(Uint8Array.of(parseInt(hex, 16))));
    } else if (sign === '*') {
      group.skip = true;
    } else if (sign) {
      add({ '~': ' ', '-': '', _: '-', '\r': '\n', '\n': '\n' }[sign] ?? sign);
    } else if (text) {
      add(text);
    }
  }
  return out;
}

const xmlEntities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const unescapeXml = (text) =>
  text.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(amp|lt|gt|quot|apos));/gi, (all, hex, decimal, named) =>
    named ? xmlEntities[named.toLowerCase()] : String.fromCodePoint(parseInt(hex ?? decimal, hex ? 16 : 10)),
  );

function nuspecOf(xml) {
  const clean = withoutComments(xml);
  const field = (tag) => {
    const [, attributes = '', value = ''] = new RegExp(`<${tag}(\\s[^>]*)?>([\\s\\S]*?)</${tag}>`).exec(clean) ?? [];
    const plain = unescapeXml(value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1'));
    return { attributes, value: plain.replace(/\s+/g, ' ').trim() };
  };
  const license = field('license');
  return {
    license: license.value,
    isFile: /\btype\s*=\s*["']file["']/.test(license.attributes),
    copyright: field('copyright').value,
    authors: field('authors').value,
  };
}

// The path itself when it is a file, or every file in it.
function filesAt(path) {
  if (!existsSync(path)) return [];
  if (!statSync(path).isDirectory()) return [path];
  return readdirSync(path).sort().flatMap((name) => filesAt(join(path, name)));
}

function textFrom(file) {
  const text = textOf(readFileSync(file));
  return tidy(/\.rtf$/i.test(file) ? plainFromRtf(text) : text);
}

// The license file that the nuspec names, when it is inside the package.
function namedFile(folder, path) {
  const full = resolve(folder, path.replaceAll('\\', '/'));
  const inside = relative(folder, full);
  return inside && !inside.startsWith('..') && !isAbsolute(inside) ? full : undefined;
}

// The license and notice texts of one server package in the cache, or what is wrong with it.
export function noticeOf({ name, version, folder }, exceptions) {
  const spec = nuspecOf(readFileSync(join(folder, `${name.toLowerCase()}.nuspec`), 'utf8'));
  const problems = [];
  const excepted = findException(exceptions, { system: 'nuget', name, version }, 'license');
  if (!excepted && (spec.isFile || !licenseAllowed(spec.license))) {
    if (spec.isFile) problems.push('a license file is not allowed without an exception');
    else problems.push(spec.license ? `license ${printable(spec.license)} is not allowed` : 'no license');
  }

  const top = readdirSync(folder).sort();
  const named = spec.isFile ? namedFile(folder, spec.license) : undefined;
  const licenses = new Set(top.filter((entry) => licenseName.test(entry)).flatMap((entry) => filesAt(join(folder, entry))));
  for (const file of named ? filesAt(named) : []) licenses.add(file);
  const blocks = [...licenses].map(textFrom).filter(Boolean).map((text) => ({ text, line: '' }));

  if (blocks.length === 0) {
    const standard = spec.isFile ? undefined : standardTexts[spec.license.toLowerCase()];
    const line = spec.copyright || (spec.authors && `Authors: ${spec.authors}`);
    if (!standard) {
      if (problems.length === 0) problems.push('no license text');
    } else if (!line) {
      problems.push('no copyright line and no authors');
    } else {
      blocks.push({ text: textFrom(fileURLToPath(new URL(`./license-texts/${standard}.txt`, import.meta.url))), line });
    }
  }

  const notices = top
    .filter((entry) => noticeName.test(entry) && !licenseName.test(entry))
    .flatMap((entry) => filesAt(join(folder, entry)))
    .filter((file) => !licenses.has(file));
  blocks.push(...notices.map(textFrom).filter(Boolean).map((text) => ({ text, line: '' })));
  return { blocks, problems };
}

function clientNotice(entry, exceptions) {
  const { name, version, identifier, text } = entry ?? {};
  if (typeof name !== 'string' || !name || typeof version !== 'string' || !version) {
    throw new Error('the client list has an entry with no name or version');
  }
  const problems = [];
  if (typeof identifier !== 'string' || !identifier.trim()) {
    problems.push('no license');
  } else if (!licenseAllowed(identifier) && !findException(exceptions, { system: 'npm', name, version }, 'license')) {
    problems.push(`license ${printable(identifier)} is not allowed`);
  }
  const words = typeof text === 'string' ? tidy(text) : '';
  if (!words) problems.push('no license text');
  return { name, version, problems, blocks: [{ text: words, line: '' }] };
}

// An error names the file by its short name, so that no path of this computer shows.
function readJson(path, name) {
  let text;
  try {
    text = readFileSync(path, 'utf8');
  } catch {
    throw new Error(`${name} is missing or cannot be read`);
  }
  try {
    return JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    throw new Error(`${name} is not JSON`);
  }
}

const oneLine = (text) => text.replace(/\s+/g, ' ').trim();

// What is wrong with a text that must hold the whole MIT license, from its first granting words on.
function mitProblems(text) {
  const standard = textFrom(fileURLToPath(new URL('./license-texts/MIT.txt', import.meta.url)));
  const wording = oneLine(standard.slice(standard.indexOf('Permission is hereby granted')));
  return oneLine(text).includes(wording) ? [] : ['its text is not the whole MIT license'];
}

function toolNotice(root, { name, end }, exceptions) {
  const manifest = `the package.json of ${name}`;
  const folder = join(root, 'olmcp.client/node_modules', name);
  const installed = readJson(join(folder, 'package.json'), manifest);
  if (installed?.name !== name) throw new Error(`${manifest} gives another name`);

  const problems = [];
  const texts = readdirSync(folder)
    .sort()
    .filter((entry) => licenseName.test(entry))
    .flatMap((entry) => filesAt(join(folder, entry)))
    .map((file) => {
      const text = textFrom(file);
      if (!end) return text;
      const lines = text.split('\n');
      const at = lines.findIndex((line) => line.trim() === end);
      if (at >= 0) return lines.slice(0, at).join('\n');
      problems.push(`its license file has no line ${end}`);
      return text;
    });
  const { version, license } = installed;
  const notice = clientNotice({ name, version, identifier: license, text: texts.join('\n\n') }, exceptions);
  if (license === 'MIT') problems.push(...mitProblems(notice.blocks[0].text));
  return { ...notice, problems: [...notice.problems, ...problems] };
}

function keptNotice(root, { name, version }, exceptions) {
  const text = textFrom(join(root, 'tools/gates/license-texts', `${name}.txt`));
  return clientNotice({ name, version, identifier: 'MIT', text }, exceptions);
}

// D-186: the file gives no version of esbuild, so the notice names the Rolldown it came with.
function esbuildNotice(root, exceptions) {
  const file = 'the THIRD-PARTY-LICENSE of rolldown';
  const folder = join(root, 'olmcp.client/node_modules/rolldown');
  let all;
  try {
    all = textFrom(join(folder, 'THIRD-PARTY-LICENSE'));
  } catch {
    throw new Error(`${file} is missing or cannot be read`);
  }
  const found = all.split(/^---$/m).filter((part) => part.split('\n').some((line) => line.trim() === esbuildLine));
  if (found.length !== 1) throw new Error(`${file} must have one part for esbuild, found ${found.length}`);

  const { version } = readJson(join(folder, 'package.json'), 'the package.json of rolldown');
  const entry = { name: 'esbuild', version: `in rolldown ${version}`, identifier: 'MIT', text: found[0] };
  const notice = clientNotice(entry, exceptions);
  return { ...notice, problems: [...notice.problems, ...mitProblems(notice.blocks[0].text)] };
}

function serverNotices(root, published, exceptions) {
  const folders = Object.keys(readJson(join(root, assetsFile), assetsFile)?.packageFolders ?? {});
  return serverPackages(readJson(join(published, depsFile), depsFile)).map(({ name, version }) => {
    const id = name.toLowerCase();
    const folder = folders
      .map((base) => join(base, id, version.toLowerCase()))
      .find((path) => existsSync(join(path, `${id}.nuspec`)));
    if (!folder) throw new Error(`${name} ${version} is not in the package cache, restore first`);
    return { name, version, ...noticeOf({ name, version, folder }, exceptions) };
  });
}

// One part for each text, with every package that has it.
function noticesFile(packages) {
  const parts = new Map();
  for (const { name, version, blocks } of packages) {
    for (const { text, line } of blocks) {
      const key = JSON.stringify([line, text]);
      if (!parts.has(key)) parts.set(key, { names: new Set(), line, text });
      parts.get(key).names.add(`${name} ${version}`);
    }
  }
  const rule = '='.repeat(78);
  const body = [...parts.values()].map(({ names, line, text }) =>
    [rule, ...names, rule, '', ...(line ? [line, ''] : []), text, ''].join('\n'),
  );
  const intro = 'This app holds the work of others. Each part names the packages and gives their license or notice.';
  return ['Third-party notices', '', intro, '', ...body].join('\n');
}

export function run(args, { root, log = console.log, report = console.error }) {
  try {
    if (args.length !== 3 || !args.every(Boolean)) {
      throw new Error('name the published folder, the client licenses.json and the output file');
    }
    const [published, clientList, output] = args.map((path) => resolve(path));
    // So that a failed run leaves no older file to ship.
    rmSync(output, { force: true });
    const exceptions = parseExceptions(readProjectFile(root, exceptionList, new Set(), true));
    const client = readJson(clientList, 'the client list');
    if (!Array.isArray(client) || client.length === 0) throw new Error('the client list is empty or not a list');

    const packages = [
      ...serverNotices(root, published, exceptions),
      ...client.map((entry) => clientNotice(entry, exceptions)),
      ...shippedTools.map((tool) => toolNotice(root, tool, exceptions)),
      keptNotice(root, shims, exceptions),
      esbuildNotice(root, exceptions),
    ].sort((a, b) => byPackage({ ...a, system: '' }, { ...b, system: '' }));
    const findings = packages.flatMap(({ name, version, problems }) =>
      problems.map((problem) => `${printable(name)} ${printable(version)}: ${problem}`),
    );
    for (const finding of findings) report(finding);
    log(`notices: ${packages.length} packages, ${findings.length} findings`);
    if (findings.length > 0) return 1;

    mkdirSync(dirname(output), { recursive: true });
    writeFileSync(output, noticesFile(packages));
    return 0;
  } catch (error) {
    // A file system error carries a full path in its message.
    report(`notices could not run: ${error.code ? `a file could not be read or written (${error.code})` : error.message}`);
    return 2;
  }
}

// Anything but a plain import runs the check, so it cannot pass by doing nothing.
if (import.meta.main !== false) {
  process.exitCode = run(process.argv.slice(2), { root: fileURLToPath(new URL('../../', import.meta.url)) });
}

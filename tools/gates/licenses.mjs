// Fails on a client package license that is not allowed, and keeps the
// client project SDK inside Visual Studio (D-60).
// Exit codes: 0 clean, 1 findings, 2 the check could not run.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  byPackage,
  clientLock,
  exceptionList,
  findException,
  label,
  npmPackages,
  parseExceptions,
  parseJson,
  printable,
  readProjectFile,
  trackedFiles,
} from './package-age.mjs';

export const allowedLicenses = ['MIT', 'Apache-2.0', 'BSD-2-Clause', 'BSD-3-Clause', 'ISC', '0BSD'];
const allowed = new Set(allowedLicenses.map((id) => id.toLowerCase()));

const clientProject = 'olmcp.client/olmcp.client.esproj';
const clientSdk = /Microsoft\.VisualStudio\.JavaScript\.Sdk|\.esproj/i;

// An SPDX expression: AND binds tighter than OR. Anything else is refused.
export function licenseAllowed(expression) {
  if (typeof expression !== 'string') return false;
  const tokens = expression.match(/\(|\)|[^\s()]+/g) ?? [];
  let at = 0;
  const take = (word) => {
    if (tokens[at]?.toLowerCase() !== word) return false;
    at += 1;
    return true;
  };
  // Each part gives true or false, or null when the text is not an expression.
  const joined = (word, part, combine) => () => {
    let result = part();
    while (result !== null && take(word)) {
      const right = part();
      result = right === null ? null : combine(result, right);
    }
    return result;
  };
  const single = () => {
    if (take('(')) {
      const inner = choice();
      return take(')') ? inner : null;
    }
    const id = tokens[at]?.toLowerCase();
    if (id === undefined || [')', 'and', 'or', 'with'].includes(id)) return null;
    at += 1;
    return allowed.has(id);
  };
  const combination = joined('and', single, (left, right) => left && right);
  const choice = joined('or', combination, (left, right) => left || right);
  const result = choice();
  return result === true && at === tokens.length;
}

export function checkLicenses({ packages, exceptions }) {
  const failures = [];
  const excepted = [];
  for (const pkg of [...packages].sort(byPackage)) {
    if (licenseAllowed(pkg.license)) continue;
    const given = typeof pkg.license === 'string' && pkg.license.trim() !== '';
    const exception = findException(exceptions, pkg, 'license');
    if (exception) {
      excepted.push({ ...pkg, why: given ? printable(pkg.license) : 'no license', ruling: exception.ruling });
    } else {
      failures.push({ ...pkg, why: given ? `license ${printable(pkg.license)} is not allowed` : 'no license' });
    }
  }
  return { failures, excepted };
}

// Tracked files and new ones that git does not ignore.
const projectFiles = (root) =>
  execFileSync('git', ['-C', root, 'ls-files', '-z', '--cached', '--others', '--exclude-standard'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    maxBuffer: 64 * 1024 * 1024,
  })
    .split('\0')
    .filter((path) => path !== '' && existsSync(join(root, path)));

function checkClientProject(text, exceptions) {
  const xml = text.replace(/<!--[\s\S]*?-->/g, '');
  const sdks = /<Project\s[^>]*?\bSdk\s*=\s*"([^"]*)"/.exec(xml)?.[1].split(';') ?? [];
  const problems = [];
  const excepted = [];
  if (sdks.length === 0) problems.push('the Project element names no Sdk');
  for (const sdk of sdks) {
    const [name, version, ...rest] = sdk.trim().split('/');
    const pkg = { system: 'msbuild-sdk', name, version };
    const exception = rest.length === 0 && findException(exceptions, pkg, 'license');
    if (exception) excepted.push(`${name} ${version} (${exception.ruling})`);
    else problems.push(`SDK ${printable(sdk)} is not an approved exception`);
  }
  if (/<Sdk\s|<Import\s[^>]*?\bSdk\s*=/i.test(xml)) problems.push('an SDK is named outside the Project element');
  return { problems, excepted };
}

// A command with no project file would pick up the solution file, and with it the client project.
const buildCommand = /\bdotnet(\.exe)?\s+(restore|build|test|publish|run|pack|msbuild|format|list)\b|\bmsbuild\b/i;

function checkWorkflow(text) {
  const problems = [];
  const lines = text.split(/\r?\n/);
  for (let at = 0; at < lines.length; at += 1) {
    const number = at + 1;
    let line = lines[at];
    while (line.endsWith('\\') && at + 1 < lines.length) line = line.slice(0, -1) + lines[(at += 1)];
    if (/^\s*#/.test(line) || /^\s*(-\s+)?name:/.test(line)) continue;
    if (/\.(esproj|slnx?)\b/i.test(line)) {
      problems.push({ number, why: 'names the client project or the solution file' });
    } else if (line.split(/&&|\|\||[;|&]/).some((part) => buildCommand.test(part) && !/\.csproj\b/i.test(part))) {
      problems.push({ number, why: 'name the .csproj, or the solution file is picked up' });
    }
  }
  return problems;
}

export function run({ root, log = console.log, report = console.error }) {
  try {
    const exceptions = parseExceptions(readProjectFile(root, exceptionList, new Set(), true));
    const read = (path) => readFileSync(join(root, path), 'utf8');
    let findings = 0;
    const fail = (text) => {
      findings += 1;
      report(text);
    };

    const lock = readProjectFile(root, clientLock, trackedFiles(root));
    if (lock === undefined) {
      log(`${clientLock}: not on disk or in git, npm was not checked`);
    } else {
      const packages = npmPackages(parseJson(lock, clientLock));
      if (packages.length === 0) throw new Error(`${clientLock} has no packages`);
      const { failures, excepted } = checkLicenses({ packages, exceptions });
      for (const pkg of excepted) log(`exception: ${label(pkg)}: ${pkg.why} (${pkg.ruling})`);
      for (const pkg of failures) fail(`${label(pkg)}: ${pkg.why}`);
      log(`checked ${packages.length} npm packages: ${failures.length} failed, ${excepted.length} excepted`);
    }

    const files = projectFiles(root);
    if (existsSync(join(root, clientProject))) {
      const { problems, excepted } = checkClientProject(read(clientProject), exceptions);
      for (const sdk of excepted) log(`exception: ${clientProject}: ${sdk}`);
      for (const problem of problems) fail(`${clientProject}: ${problem}`);
    }
    for (const path of files.filter((path) => /\.(csproj|props|targets)$/i.test(path))) {
      if (clientSdk.test(read(path))) fail(`${printable(path)}: uses the client project or its SDK`);
    }
    const workflows = files.filter((path) => /^\.github\/workflows\/[^/]+\.ya?ml$/i.test(path));
    for (const path of workflows) {
      for (const { number, why } of checkWorkflow(read(path))) fail(`${printable(path)}:${number}: ${why}`);
    }
    log(`checked the client project rule in project files and ${workflows.length} workflow files`);
    return findings > 0 ? 1 : 0;
  } catch (error) {
    report(`license check could not run: ${error.message}`);
    return 2;
  }
}

// Anything but a plain import runs the check, so it cannot pass by doing nothing.
if (import.meta.main !== false) process.exitCode = run({ root: fileURLToPath(new URL('../../', import.meta.url)) });

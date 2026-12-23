// Runs the approved nuget-license tool on both projects, with our own lists.
// Needs `dotnet tool restore` and a package restore first.
// Exit codes: 0 clean, 1 findings, 2 the check could not run.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { allowedLicenses, licenseAllowed } from './licenses.mjs';
import {
  byPackage,
  exceptionList,
  findException,
  label,
  nugetPackages,
  parseExceptions,
  parseJson,
  printable,
  readProjectFile,
} from './package-age.mjs';

const projects = ['OLMCP.Server/OLMCP.Server.csproj', 'OLMCP.Server.Tests/OLMCP.Server.Tests.csproj'];
// The tool's marks for a license taken from our override list.
const overridden = 4;
const marker = (ruling) => `LicenseRef-${ruling}`;

export const overrideList = (exceptions) =>
  exceptions
    .filter(({ system, kind }) => system === 'nuget' && kind === 'license')
    .map(({ name, version, ruling }) => ({ Id: name, Version: version, License: marker(ruling) }));

export function runTool(args, { root, command = 'dotnet' }) {
  return spawnSync(command, ['tool', 'run', 'nuget-license', '--', ...args], {
    cwd: root,
    env: { ...process.env, DOTNET_CLI_TELEMETRY_OPTOUT: '1', DOTNET_NOLOGO: '1' },
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    maxBuffer: 64 * 1024 * 1024,
    timeout: 10 * 60 * 1000,
  });
}

function toolResults({ status, stdout, stderr, error }) {
  const said = () => printable((stderr || stdout || '').trim().split('\n')[0]);
  if (error || status === null) throw new Error(`the tool did not run (${error?.code ?? error?.message ?? 'stopped'})`);
  let results;
  try {
    results = JSON.parse(stdout.replace(/^\uFEFF/, ''));
  } catch {
    throw new Error(`the tool did not answer with JSON (exit ${status}) ${said()}`);
  }
  if (!Array.isArray(results) || results.length === 0) throw new Error('the tool reported no packages');
  return results.map((result) => {
    const { PackageId: name, PackageVersion: version } = result ?? {};
    if (typeof name !== 'string' || typeof version !== 'string') {
      throw new Error('the tool reported a package with no name or version');
    }
    return { system: 'nuget', name, version, result };
  });
}

// Judges each license again, so a changed answer format cannot pass by hiding its errors.
function judge(packages, exceptions) {
  const failures = [];
  const excepted = [];
  for (const { result, ...pkg } of packages) {
    const { License: license, LicenseUrl: link, LicenseInformationOrigin: origin } = result;
    const errors = result.ValidationErrors ?? [];
    const exception = findException(exceptions, pkg, 'license');
    if (errors.length === 0) {
      if (exception && origin === overridden && license === marker(exception.ruling)) {
        excepted.push({ ...pkg, ruling: exception.ruling });
        continue;
      }
      if (licenseAllowed(license)) continue;
    }
    const what = license ? `license ${printable(license)} is not allowed` : 'no license';
    failures.push({ ...pkg, why: link ? `${what}, link: ${printable(link)}` : what });
  }
  return { failures: failures.sort(byPackage), excepted: excepted.sort(byPackage) };
}

export function run({ root, tool = (args) => runTool(args, { root }), log = console.log, report = console.error }) {
  let folder;
  try {
    const exceptions = parseExceptions(readProjectFile(root, exceptionList, new Set(), true));
    const overrides = overrideList(exceptions);
    folder = mkdtempSync(join(tmpdir(), 'olmcp-nuget-license-'));
    const allowedFile = join(folder, 'allowed.json');
    const overrideFile = join(folder, 'overrides.json');
    const markers = new Set(overrides.map(({ License }) => License));
    writeFileSync(allowedFile, JSON.stringify([...allowedLicenses, ...markers]));
    writeFileSync(overrideFile, JSON.stringify(overrides));

    let failed = 0;
    for (const project of projects) {
      const lockPath = `${dirname(project)}/packages.lock.json`;
      const locked = nugetPackages(parseJson(readProjectFile(root, lockPath, new Set(), true), lockPath), lockPath);
      const answer = tool(['-i', project, '-t', '-a', allowedFile, '-override', overrideFile, '-o', 'Json']);
      const packages = toolResults(answer);
      const { failures, excepted } = judge(packages, exceptions);
      // It exits with an error when a license fails. With none failed, something else went wrong.
      if (answer.status !== 0 && failures.length === 0) throw new Error(`the tool failed with exit ${answer.status}`);

      const seen = new Set(packages.map(({ name, version }) => `${name.toLowerCase()} ${version}`));
      const unseen = locked.filter(({ name, version }) => !seen.has(`${name.toLowerCase()} ${version}`));
      if (unseen.length > 0) {
        const names = [...new Set(unseen.map(({ name, version }) => printable(`${name} ${version}`)))];
        throw new Error(`${project}: restore again, these locked packages were not checked: ${names.join(', ')}`);
      }

      log(`${project}: ${packages.length} packages, ${failures.length} failed, ${excepted.length} excepted`);
      for (const pkg of excepted) log(`exception: ${label(pkg)} (${pkg.ruling})`);
      for (const pkg of failures) report(`${label(pkg)}: ${pkg.why}`);
      failed += failures.length;
    }
    return failed > 0 ? 1 : 0;
  } catch (error) {
    report(`NuGet license check could not run: ${error.message}`);
    return 2;
  } finally {
    if (folder) rmSync(folder, { recursive: true, force: true });
  }
}

// Anything but a plain import runs the check, so it cannot pass by doing nothing.
if (import.meta.main !== false) process.exitCode = run({ root: fileURLToPath(new URL('../../', import.meta.url)) });

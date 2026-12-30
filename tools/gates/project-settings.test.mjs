// Approved settings that no other check reads. A loosened one must fail here.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { withoutComments } from './comments.mjs';

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const linesOf = (path) => read(path).split('\n').filter(Boolean);

const iconProblem = (svg) => /script|foreignobject|href|url\(|style|data:|<!|<\?|\son\w+\s*=/i.exec(svg)?.[0];

test('the tab icon holds no code, link or embedded data', () => {
  assert.equal(iconProblem(read('olmcp.client/public/favicon.svg')), undefined);
});

for (const [name, bad] of [
  ['a script', '<svg><script>1</script></svg>'],
  ['an event', '<svg onload="1"/>'],
  ['a link', '<svg><a href="https://example.com"/></svg>'],
  ['embedded data', '<svg><image src="data:image/png;base64,AA"/></svg>'],
  ['an entity', '<!DOCTYPE svg><svg/>'],
]) {
  test(`an icon with ${name} is refused`, () => {
    assert.ok(iconProblem(bad));
  });
}

// On Linux git tells capitals apart, so the check does too. The ignore list of the user does not count.
const ignored = (path) =>
  spawnSync('git', ['-c', 'core.ignorecase=false', '-c', 'core.excludesFile=', 'check-ignore', '--quiet', '--no-index', path], {
    cwd: new URL('../../', import.meta.url),
    stdio: 'ignore',
  }).status;

test('D-387: git ignores the login files of a host', () => {
  for (const path of [
    'site.PublishSettings',
    'example/site.publishsettings',
    'OLMCP.Server/Properties/PublishProfiles/host.pubxml',
    'OLMCP.Server/Properties/PublishProfiles/host.pubxml.user',
  ]) {
    assert.equal(ignored(path), 0, path);
  }
  assert.equal(ignored('OLMCP.Server/Program.cs'), 1);
});

test('npm installs are locked down', () => {
  assert.deepEqual(linesOf('olmcp.client/.npmrc').sort(), [
    'allow-git=none',
    'allow-remote=none',
    'engine-strict=true',
    'ignore-scripts=true',
    'min-release-age=15',
    'save-exact=true',
  ]);
});

test('TypeScript is strict', () => {
  const { compilerOptions } = JSON.parse(read('olmcp.client/tsconfig.json'));
  assert.equal(compilerOptions.strict, true);
  assert.equal(compilerOptions.noUncheckedIndexedAccess, true);
});

test('every NuGet version is exact', () => {
  const versions = [...read('Directory.Packages.props').matchAll(/<PackageVersion\b[^>]*>/g)].map(([line]) => line);
  assert.ok(versions.length > 0, 'no package version found');
  for (const line of versions) {
    assert.match(line, /^<PackageVersion Include="[^"]+" Version="\d+(\.\d+)+" \/>$/);
  }
});

test('the .NET build settings stay strict', () => {
  const props = read('Directory.Build.props');
  for (const [name, value] of [
    ['Nullable', 'enable'],
    ['TreatWarningsAsErrors', 'true'],
    ['RestorePackagesWithLockFile', 'true'],
    ['NuGetAudit', 'true'],
    ['NuGetAuditMode', 'all'],
    ['NuGetAuditLevel', 'low'],
  ]) {
    const found = [...props.matchAll(new RegExp(`<${name}>([^<]*)</${name}>`, 'g'))].map((match) => match[1]);
    assert.deepEqual(found, [value], name);
  }
});

test('the app runs with the smaller memory mode', () => {
  const project = withoutComments(read('OLMCP.Server/OLMCP.Server.csproj'));
  for (const name of ['ServerGarbageCollection', 'ConcurrentGarbageCollection']) {
    const found = [...project.matchAll(new RegExp(`<${name}\\b[^>]*>([^<]*)</${name}>`, 'g'))];
    assert.deepEqual(found.map((match) => match[1]), ['false'], name);
  }
});

test('packages come from nuget.org only', () => {
  const sources = [...read('nuget.config').matchAll(/<(clear|add)\b[^>]*>/g)].map(([line]) => line);
  assert.deepEqual(sources, [
    '<clear />',
    '<add key="nuget.org" value="https://api.nuget.org/v3/index.json" protocolVersion="3" />',
  ]);
});

test('the owner is named for every file', () => {
  assert.deepEqual(linesOf('.github/CODEOWNERS'), ['* @loudiamond13', '/.github/ @loudiamond13']);
});

test('the pull request template keeps its seven boxes', () => {
  const boxes = linesOf('.github/pull_request_template.md').filter((line) => line.startsWith('- [ ] '));
  assert.equal(boxes.length, 7);
  for (const word of ['Tests', 'warnings', 'design', 'skeleton', 'WCAG', 'security', 'secrets']) {
    assert.ok(boxes.some((line) => line.includes(word)), word);
  }
});

test('Dependabot groups its updates, waits 15 days and leaves out major versions', () => {
  const entry = (ecosystem, directory, group, prefix) => [
    `  - package-ecosystem: ${ecosystem}`,
    `    directory: ${directory}`,
    '    schedule:',
    '      interval: monthly',
    '    cooldown:',
    '      default-days: 15',
    '    groups:',
    `      ${group}:`,
    '        patterns: ["*"]',
    '    ignore:',
    '      - dependency-name: "*"',
    '        update-types: ["version-update:semver-major"]',
    '    commit-message:',
    `      prefix: ${prefix}`,
  ];
  assert.deepEqual(linesOf('.github/dependabot.yml'), [
    '# Security updates come at once. They do not wait.',
    'version: 2',
    'updates:',
    ...entry('npm', '/olmcp.client', 'npm', 'build'),
    ...entry('nuget', '/', 'nuget', 'build'),
    ...entry('github-actions', '/', 'actions', 'ci'),
  ]);
});

test('the license names the owner and the readme says what it leaves out', () => {
  const [, owner] = /^\* @(\S+)$/m.exec(read('.github/CODEOWNERS'));
  const license = read('LICENSE').split('\n');
  assert.equal(license[0], 'MIT License');
  assert.ok(license.includes(`Copyright (c) 2026 ${owner}`), 'no copyright line with the owner');
  assert.ok(
    read('README.md').includes(
      "The license does not cover the parish's name, logo, photos and texts. They stay the parish's own, and nobody may use them without its permission.",
    ),
    'no note on what the license leaves out',
  );
});

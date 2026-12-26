// D-94: GitHub's dependency review allows by name exactly the packages with a license exception that it can see.
// It sees the npm lock file and the packages a .csproj file names. It sees no SDK, tool or indirect NuGet package.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url));
const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8').replaceAll('\r\n', '\n');

const namedByProjects = () => {
  const projects = execFileSync('git', ['ls-files', '*.csproj'], { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean);
  assert.ok(projects.length > 0, 'no project file found');
  return new Set(
    projects.flatMap((project) => [...read(project).matchAll(/<PackageReference\s+Include="([^"]+)"/g)].map((match) => match[1])),
  );
};

const listInWorkflow = () => {
  const block = /^( +)allow-dependencies-licenses: >-\n((?:\1 +\S.*\n?)+)/m.exec(read('.github/workflows/hygiene.yml'));
  assert.ok(block, 'hygiene.yml has no allow-dependencies-licenses block');
  return block[2].split(',').map((entry) => entry.trim()).filter(Boolean);
};

test('the dependency review allows the license exceptions it can see, and nothing else', () => {
  const named = namedByProjects();
  const expected = JSON.parse(read('tools/gates/package-exceptions.json'))
    .filter(({ kind }) => kind === 'license')
    .filter(({ system, name }) => system === 'npm' || (system === 'nuget' && named.has(name)))
    .map(({ system, name }) => `pkg:${system}/${name.replaceAll('@', '%40')}`);

  assert.deepEqual(listInWorkflow().sort(), expected.sort());
});

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { checkLayout } from './client-layout.mjs';

const script = fileURLToPath(new URL('./client-layout.mjs', import.meta.url));

// Written out again here, so a change to the list in the script has to be made twice.
const folders = [
  'assets',
  'components',
  'hooks',
  'types',
  'utils',
  'ui',
  'lib',
  'core/api',
  'core/routes',
  'layouts',
  'modules/public/components',
  'modules/public/hooks',
  'modules/public/services',
  'modules/public/pages',
  'modules/admin/components',
  'modules/admin/hooks',
  'modules/admin/services',
  'modules/admin/pages',
];

const refused = (...paths) => checkLayout(paths).map((finding) => finding.path);

test('a file directly in each allowed folder passes', () => {
  assert.equal(folders.length, 18);
  assert.deepEqual(checkLayout(folders.map((folder) => `src/${folder}/sample.ts`)), []);
});

test('a file in any other folder is refused', () => {
  for (const path of [
    'src/pages/Home.tsx',
    'src/modules/shared/a.ts',
    'src/modules/a.ts',
    'src/modules/public/a.ts',
    'src/core/a.ts',
    'src/components/forms/Input.tsx',
    'src/modules/public/pages/home/Home.tsx',
    'src/__tests__/a.ts',
  ]) {
    assert.deepEqual(refused(path), [path]);
  }
});

test('a folder that differs only in letter case is refused', () => {
  for (const [path, folder] of [
    ['src/Components/Card.tsx', 'components'],
    ['src/core/API/client.ts', 'core/api'],
    ['src/Modules/public/pages/Home.tsx', 'modules/public/pages'],
  ]) {
    const findings = checkLayout([path]);

    assert.equal(findings.length, 1, path);
    assert.ok(findings[0].message.includes(`letter case from src/${folder}`), findings[0].message);
  }
});

test('the two entry files, their tests and the stylesheet pass directly in src', () => {
  const paths = ['src/App.tsx', 'src/App.test.tsx', 'src/main.tsx', 'src/main.test.tsx', 'src/index.css'];

  assert.deepEqual(checkLayout(paths), []);
});

test('any other file directly in src is refused', () => {
  for (const path of ['src/helpers.ts', 'src/app.tsx', 'src/App.ts', 'src/vite-env.d.ts', 'src/Index.css']) {
    assert.deepEqual(refused(path), [path]);
  }
});

test('a second CSS file is refused wherever it is', () => {
  const extra = [
    'src/App.css',
    'src/components/Card.CSS',
    'src/components/Card.module.css',
    'src/modules/admin/pages/Users.scss',
    'src/ui/theme.less',
    'src/ui/theme.sass',
  ];

  const findings = checkLayout(['src/index.css', ...extra]);

  assert.deepEqual(
    findings.map((finding) => finding.path),
    [...extra].sort(),
  );
  for (const { message } of findings) assert.match(message, /src\/index\.css/);
});

test('a style file outside src is refused, with each ending in any letter case', () => {
  const outside = [
    'public/other.css',
    'public/theme.sass',
    'extra.css',
    'extra.LESS',
    'e2e/x.scss',
    'e2e/Y.Css',
    'test/z.less',
  ];

  const findings = checkLayout(['src/index.css', ...outside]);

  assert.deepEqual(
    findings.map((finding) => finding.path),
    [...outside].sort(),
  );
  for (const { message } of findings) assert.equal(message, 'src/index.css is the only stylesheet');
});

test('every other common type of stylesheet is refused, inside and outside src', () => {
  const extra = [
    'src/ui/theme.styl',
    'src/ui/theme.STYLUS',
    'src/components/Card.module.pcss',
    'src/components/Card.PostCSS',
    'src/ui/theme.sss',
    'public/theme.styl',
    'public/theme.stylus',
    'extra.pcss',
    'e2e/x.postcss',
    'test/z.SSS',
  ];

  const findings = checkLayout(['src/index.css', ...extra]);

  assert.deepEqual(
    findings.map((finding) => finding.path),
    [...extra].sort(),
  );
  for (const { message } of findings) assert.equal(message, 'src/index.css is the only stylesheet');
});

test('a test beside its file passes', () => {
  const paths = [
    'src/components/Card.tsx',
    'src/components/Card.test.tsx',
    'src/components/Badge.tsx',
    'src/components/Badge.test.ts',
    'src/utils/money.ts',
    'src/utils/money.test.ts',
    'src/hooks/useThing.ts',
    'src/hooks/useThing.test.tsx',
  ];

  assert.deepEqual(checkLayout(paths), []);
});

test('a test that is not beside its file is refused', () => {
  assert.deepEqual(refused('src/components/Card.test.tsx'), ['src/components/Card.test.tsx']);
  assert.deepEqual(refused('src/components/Card.test.tsx', 'src/ui/Card.tsx'), ['src/components/Card.test.tsx']);
  assert.deepEqual(refused('src/components/Card.test.tsx', 'src/components/card.tsx'), ['src/components/Card.test.tsx']);
  assert.deepEqual(refused('src/App.test.tsx', 'src/main.tsx'), ['src/App.test.tsx']);
});

test('a test with the browser test name is refused, also beside its file', () => {
  assert.deepEqual(refused('src/utils/money.ts', 'src/utils/money.spec.ts'), ['src/utils/money.spec.ts']);
  assert.deepEqual(refused('src/ui/Card.tsx', 'src/ui/Card.spec.tsx'), ['src/ui/Card.spec.tsx']);
});

test('a JavaScript file is refused', () => {
  for (const path of [
    'src/utils/money.js',
    'src/components/Card.jsx',
    'src/utils/a.mjs',
    'src/utils/b.cjs',
    'src/main.jsx',
  ]) {
    const findings = checkLayout([path]);

    assert.equal(findings.length, 1, path);
    assert.match(findings[0].message, /TypeScript/);
  }
});

test('a .mts or .cts file under src is refused, also a test', () => {
  for (const path of [
    'src/utils/money.mts',
    'src/utils/money.cts',
    'src/utils/example.test.mts',
    'src/utils/example.test.cts',
    'src/components/Card.MTS',
  ]) {
    const findings = checkLayout([path]);

    assert.equal(findings.length, 1, path);
    assert.match(findings[0].message, /use \.ts or \.tsx/);
  }
});

test('an empty or missing src is refused', () => {
  for (const paths of [[], ['package.json', 'public/icon.svg']]) {
    const findings = checkLayout(paths);

    assert.equal(findings.length, 1);
    assert.match(findings[0].message, /empty or missing/);
  }
});

test('findings are sorted by path, whatever order the files come in', () => {
  const paths = ['src/pages/b.ts', 'src/a.ts', 'src/pages/a.ts', 'src/Zed/a.ts'];
  const given = [...paths];

  assert.deepEqual(refused(...paths), ['src/Zed/a.ts', 'src/a.ts', 'src/pages/a.ts', 'src/pages/b.ts']);
  assert.deepEqual(checkLayout(paths), checkLayout([...paths].reverse()));
  assert.deepEqual(paths, given);
});

async function check(t, files) {
  const client = await mkdtemp(join(tmpdir(), 'olmcp-layout-'));
  t.after(() => rm(client, { recursive: true, force: true }));
  for (const name of files) {
    await mkdir(dirname(join(client, name)), { recursive: true });
    await writeFile(join(client, name), '');
  }
  const result = spawnSync(process.execPath, [script, client], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: 60_000,
  });
  return { status: result.status, output: `${result.stdout}${result.stderr}` };
}

test('the command passes a folder that follows the rules', async (t) => {
  const run = await check(t, ['src/main.tsx', 'src/modules/public/pages/Home.tsx', 'public/icon.svg', 'index.html']);

  assert.equal(run.status, 0, run.output);
});

test('the command reads the folder and prints every finding in order', async (t) => {
  const run = await check(t, ['src/pages/Home.tsx', 'src/components/b.css', 'src/components/a.css']);

  assert.equal(run.status, 1, run.output);
  assert.deepEqual(
    run.output.match(/^src\/[^:]+/gm),
    ['src/components/a.css', 'src/components/b.css', 'src/pages/Home.tsx'],
  );
});

test('the command fails when src is empty or missing', async (t) => {
  for (const files of [[], ['src-old/main.tsx']]) {
    const run = await check(t, files);

    assert.equal(run.status, 1, run.output);
    assert.match(run.output, /empty or missing/);
  }
});

const firstWords = (output) => output.match(/^[^:\n]+/gm);

test('the command refuses a style file outside src, also in public and in the top folder', async (t) => {
  const run = await check(t, ['src/main.tsx', 'public/other.css', 'extra.sass', 'e2e/x.scss', 'public/deep/a.less']);

  assert.equal(run.status, 1, run.output);
  assert.deepEqual(firstWords(run.output), ['e2e/x.scss', 'extra.sass', 'public/deep/a.less', 'public/other.css']);
});

test('the command reads every type of stylesheet outside src', async (t) => {
  const run = await check(t, ['src/main.tsx', 'public/a.styl', 'b.stylus', 'e2e/c.pcss', 'public/d.postcss', 'e.sss']);

  assert.equal(run.status, 1, run.output);
  assert.deepEqual(firstWords(run.output), ['b.stylus', 'e.sss', 'e2e/c.pcss', 'public/a.styl', 'public/d.postcss']);
});

test('the command does not read what installs, builds and tests write', async (t) => {
  const run = await check(t, [
    'src/main.tsx',
    'node_modules/package/a.css',
    'coverage/base.css',
    'test-results/a.css',
    'playwright-report/a.css',
    'obj/a.css',
  ]);

  assert.equal(run.status, 0, run.output);
});

test('the command reads a folder with one of those names when it is not in the top folder', async (t) => {
  const run = await check(t, ['src/main.tsx', 'src/coverage/a.css', 'public/coverage/b.css', 'public/obj/c.css']);

  assert.equal(run.status, 1, run.output);
  assert.deepEqual(firstWords(run.output), ['public/coverage/b.css', 'public/obj/c.css', 'src/coverage/a.css']);
});

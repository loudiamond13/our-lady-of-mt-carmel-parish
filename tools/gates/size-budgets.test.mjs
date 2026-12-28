import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { checkSizes, firstLoad, run } from './size-budgets.mjs';

const script = fileURLToPath(new URL('./size-budgets.mjs', import.meta.url));

const entry = (file, more = {}) => ({ file, isEntry: true, ...more });
const part = (file, more = {}) => ({ file, ...more });

const home = 'src/modules/public/pages/HomePage.tsx';
const layout = 'src/layouts/AdminLayout.tsx';
const dashboard = 'src/modules/admin/pages/DashboardPage.tsx';

// A list that names no home page gets one in the entry's own file, so no size and no count changes.
function withHome(manifest) {
  if (!Object.hasOwn(Object(manifest), 'index.html') || Object.hasOwn(manifest, home)) return manifest;
  return { ...manifest, [home]: { file: manifest['index.html'].file } };
}

// Random bytes that gzip packs into exactly `size` bytes.
function packed(size) {
  const pool = randomBytes(size);
  let length = size - 200;
  for (let tries = 0; tries < 20; tries += 1) {
    const bytes = pool.subarray(0, length);
    const got = gzipSync(bytes).length;
    if (got === size) return bytes;
    length += size - got;
  }
  throw new Error(`no sample of ${size} packed bytes`);
}

async function put(path, content) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, content);
}

// A report build with a manifest, and the web folder that ships. A text manifest is written as it is.
// The page is empty unless a test gives its own, or null for none.
async function sample(t, manifest, files = {}, page = '') {
  const root = await mkdtemp(join(tmpdir(), 'olmcp-size-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const report = join(root, 'report');
  const web = join(root, 'web');
  await mkdir(report);
  await mkdir(web);
  if (manifest !== undefined) {
    const text = typeof manifest === 'string' ? manifest : JSON.stringify(withHome(manifest));
    await put(join(report, '.vite/manifest.json'), text);
  }
  if (page !== null) await put(join(web, 'index.html'), page);
  for (const [name, content] of Object.entries(files)) await put(join(web, name), content);
  return { root, report, web };
}

function judge({ report, web }) {
  const lines = [];
  const status = run([report, web], { log: (line) => lines.push(line), report: (line) => lines.push(line) });
  return { status, output: lines.join('\n') };
}

const onePublicFile = async (t, size) =>
  judge(await sample(t, { 'index.html': entry('assets/index.js') }, { 'assets/index.js': packed(size) }));

test('the first load is the entry and every static import, followed to the end', () => {
  const manifest = {
    'index.html': entry('assets/index.js', { imports: ['_a.js', '_b.js'], dynamicImports: ['src/Later.tsx'] }),
    '_a.js': part('assets/a.js', { imports: ['_shared.js'] }),
    '_b.js': part('assets/b.js', { imports: ['_shared.js'] }),
    '_shared.js': part('assets/shared.js', { imports: ['_deep.js'] }),
    '_deep.js': part('assets/deep.js'),
    'src/Later.tsx': part('assets/later.js', { isDynamicEntry: true }),
  };

  assert.deepEqual(firstLoad(manifest, 'index.html').toSorted(), [
    'assets/a.js',
    'assets/b.js',
    'assets/deep.js',
    'assets/index.js',
    'assets/shared.js',
  ]);
});

test('parts that import each other do not loop', () => {
  const manifest = {
    'index.html': entry('assets/index.js', { imports: ['_a.js'] }),
    '_a.js': part('assets/a.js', { imports: ['_b.js', 'index.html'] }),
    '_b.js': part('assets/b.js', { imports: ['_a.js'] }),
  };

  assert.deepEqual(firstLoad(manifest, 'index.html').toSorted(), ['assets/a.js', 'assets/b.js', 'assets/index.js']);
});

test('exactly 150000 compressed bytes of public JavaScript passes', async (t) => {
  const result = await onePublicFile(t, 150_000);

  assert.equal(result.status, 0, result.output);
  assert.match(
    result.output,
    /public \(index\.html, src\/modules\/public\/pages\/HomePage\.tsx\): 150\.0 KB of first-load JavaScript, limit 150 KB, files: 1/,
  );
});

test('one byte over the public limit fails, and the size does not print as the limit', async (t) => {
  const result = await onePublicFile(t, 150_001);

  assert.equal(result.status, 1, result.output);
  assert.match(result.output, /: 150\.1 KB of first-load JavaScript/);
  assert.match(result.output, /public first load is over the limit/);
});

test('each file is compressed alone and the sizes are added up', async (t) => {
  const manifest = {
    'index.html': entry('assets/index.js', { imports: ['_a.js'] }),
    '_a.js': part('assets/a.js'),
  };
  const check = async (second) => {
    const files = { 'assets/index.js': packed(100_000), 'assets/a.js': packed(second) };
    return judge(await sample(t, manifest, files));
  };

  const atLimit = await check(50_000);
  assert.equal(atLimit.status, 0, atLimit.output);

  const over = await check(50_001);
  assert.equal(over.status, 1, over.output);
});

test('a part that loads later does not count', async (t) => {
  const manifest = {
    'index.html': entry('assets/index.js', { dynamicImports: ['src/Later.tsx'] }),
    'src/Later.tsx': part('assets/later.js', { isDynamicEntry: true }),
  };
  const files = { 'assets/index.js': randomBytes(1000), 'assets/later.js': randomBytes(200_000) };

  const result = judge(await sample(t, manifest, files));

  assert.equal(result.status, 0, result.output);
});

test('the home page and its static imports count in the public first load, each file once', async (t) => {
  const manifest = {
    'index.html': entry('assets/index.js', { imports: ['_shared.js'], dynamicImports: [home] }),
    [home]: part('assets/home.js', { isDynamicEntry: true, imports: ['index.html', '_shared.js', '_card.js'] }),
    '_shared.js': part('assets/shared.js'),
    '_card.js': part('assets/card.js'),
  };
  const check = async (card) => {
    const files = {
      'assets/index.js': packed(50_000),
      'assets/shared.js': packed(40_000),
      'assets/home.js': packed(30_000),
      'assets/card.js': packed(card),
    };
    return judge(await sample(t, manifest, files));
  };

  const atLimit = await check(30_000);
  assert.equal(atLimit.status, 0, atLimit.output);
  assert.match(atLimit.output, /: 150\.0 KB of first-load JavaScript, limit 150 KB, files: 4/);

  const over = await check(30_001);
  assert.equal(over.status, 1, over.output);
  assert.match(over.output, /public first load is over the limit/);
});

test('a home page that is not in the manifest cannot be judged', async (t) => {
  await cannotRun(
    t,
    { 'index.html': entry('a.js'), [home]: undefined },
    /no src\/modules\/public\/pages\/HomePage\.tsx/,
  );
});

test('without admin files the admin count is left out, and the output says so', async (t) => {
  for (const manifest of [
    { 'index.html': entry('a.js') },
    { 'index.html': entry('a.js'), 'src/modules/administration/List.tsx': part('b.js') },
  ]) {
    const result = judge(await sample(t, manifest, { 'a.js': 'x', 'b.js': 'x' }));

    assert.equal(result.status, 0, result.output);
    assert.match(result.output, /admin: not counted, no built file belongs to the admin portal/);
    assert.doesNotMatch(result.output, /limit 250 KB/);
  }
});

test('the admin start files and their imports have the limit of 250000 bytes', async (t) => {
  const manifest = {
    'index.html': entry('assets/index.js', { dynamicImports: [layout, dashboard] }),
    [layout]: part('assets/layout.js', { isDynamicEntry: true, imports: ['index.html'] }),
    [dashboard]: part('assets/dashboard.js', { isDynamicEntry: true, imports: ['index.html', '_panel.js'] }),
    '_panel.js': part('assets/panel.js'),
  };
  const check = async (panel) => {
    const files = {
      'assets/index.js': packed(1000),
      'theme.js': packed(1000),
      'assets/layout.js': packed(100_000),
      'assets/dashboard.js': packed(100_000),
      'assets/panel.js': packed(panel),
    };
    const { report, web } = await sample(t, manifest, files, tag('/theme.js'));
    return checkSizes({ report, web });
  };

  const atLimit = await check(48_000);
  assert.deepEqual(atLimit.findings, []);
  const measured = atLimit.sizes.map(({ page, bytes, limit }) => ({ page, bytes, limit }));
  assert.deepEqual(measured, [
    { page: 'public', bytes: 2000, limit: 150_000 },
    { page: 'admin', bytes: 250_000, limit: 250_000 },
  ]);

  const over = await check(48_001);
  assert.deepEqual(over.findings, ['admin first load is over the limit']);
});

test('one admin file needs all three admin start files', async (t) => {
  for (const [keys, missing] of [
    [['src/modules/admin/pages/Users.tsx'], /no src\/layouts\/AdminLayout\.tsx entry/],
    [[dashboard], /no src\/layouts\/AdminLayout\.tsx entry/],
    [[layout], /no src\/modules\/admin\/pages\/DashboardPage\.tsx entry/],
  ]) {
    const manifest = { 'index.html': entry('a.js') };
    for (const key of keys) manifest[key] = part('b.js');

    await cannotRun(t, manifest, missing, { 'a.js': 'x', 'b.js': 'x' });
  }
});

test('an entry that is not named is a finding', async (t) => {
  const manifest = { 'index.html': entry('a.js'), 'other.html': entry('b.js') };

  const result = judge(await sample(t, manifest, { 'a.js': 'x', 'b.js': 'x' }));

  assert.equal(result.status, 1, result.output);
  assert.match(result.output, /other\.html is an entry that is not named/);
});

async function cannotRun(t, manifest, reason, files = { 'a.js': 'x' }, page = '') {
  const result = judge(await sample(t, manifest, files, page));

  assert.equal(result.status, 2, result.output);
  assert.match(result.output, /size check could not run/);
  assert.match(result.output, reason);
}

test('no manifest cannot be judged', async (t) => {
  await cannotRun(t, undefined, /the manifest is missing/);
});

test('broken JSON cannot be judged', async (t) => {
  await cannotRun(t, '{"index.html": ', /the manifest is not valid JSON/);
});

test('a manifest with no index.html entry cannot be judged', async (t) => {
  for (const manifest of [{}, { 'other.html': entry('a.js') }, '[]', 'null', '5']) {
    await cannotRun(t, manifest, /no index\.html entry|the manifest has an unknown shape/);
  }
});

test('an import that is not in the manifest cannot be judged', async (t) => {
  for (const name of ['_gone.js', 'constructor']) {
    await cannotRun(t, { 'index.html': entry('a.js', { imports: [name] }) }, /is not in the manifest/);
  }
});

test('a part with an unknown shape cannot be judged', async (t) => {
  for (const chunk of [
    { isEntry: true },
    entry(''),
    entry(7),
    entry('a.js', { imports: '_a.js' }),
    entry('a.js', { imports: [7] }),
  ]) {
    await cannotRun(t, { 'index.html': chunk }, /unknown shape/);
  }
});

test('a file that is not in the web folder cannot be judged', async (t) => {
  await cannotRun(t, { 'index.html': entry('assets/gone.js') }, /assets\/gone\.js is not in the web folder/);
});

test('a file path that leaves the web folder cannot be judged, also when the file is there', async (t) => {
  for (const path of ['../outside.js', 'assets/../../outside.js', '..']) {
    const folders = await sample(t, { 'index.html': entry(path) });
    await writeFile(join(folders.root, 'outside.js'), 'x');

    const result = judge(folders);

    assert.equal(result.status, 2, `${path}\n${result.output}`);
    assert.match(result.output, /leaves the web folder/);
  }
});

test('an absolute file path outside the web folder cannot be judged', async (t) => {
  const outside = await sample(t, undefined, {});
  const path = join(outside.root, 'outside.js');
  await writeFile(path, 'x');

  await cannotRun(t, { 'index.html': entry(path) }, /leaves the web folder/);
});

test('a missing folder argument cannot be judged', () => {
  for (const args of [[], ['only-one']]) {
    const lines = [];
    const status = run(args, { log: (line) => lines.push(line), report: (line) => lines.push(line) });

    assert.equal(status, 2, lines.join('\n'));
    assert.match(lines.join('\n'), /give the report build folder and the web folder/);
  }
});

test('the command ends with the status of the check', async (t) => {
  const command = (...args) =>
    spawnSync(process.execPath, [script, ...args], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 60_000,
    }).status;
  const { report, web } = await sample(t, { 'index.html': entry('a.js') }, { 'a.js': 'x' });

  assert.equal(command(report, web), 0);
  assert.equal(command(), 2);
});

// One script of the manifest, and these files and this page beside it.
async function judgePage(t, page, files = {}) {
  const all = { 'assets/index.js': 'x', ...files };
  return judge(await sample(t, { 'index.html': entry('assets/index.js') }, all, page));
}

const tag = (src) => `<script src="${src}"></script>`;

test('a script of the page counts in the public first load', async (t) => {
  const check = async (second) => {
    const files = { 'assets/index.js': packed(100_000), 'theme.js': packed(second) };
    return judgePage(t, tag('/theme.js'), files);
  };

  const atLimit = await check(50_000);
  assert.equal(atLimit.status, 0, atLimit.output);
  assert.match(atLimit.output, /: 150\.0 KB of first-load JavaScript, limit 150 KB, files: 2/);

  const over = await check(50_001);
  assert.equal(over.status, 1, over.output);
  assert.match(over.output, /public first load is over the limit/);
});

test('no file counts twice', async (t) => {
  for (const page of [
    tag('/assets/index.js'),
    `<script type="module" src="./assets/index.js"></script><link rel="modulepreload" href="/assets/index.js?v=1">`,
    tag('/theme.js') + tag('/theme.js?v=1'),
  ]) {
    const result = await judgePage(t, page, { 'theme.js': 'x' });

    assert.equal(result.status, 0, `${page}\n${result.output}`);
    const files = page.includes('theme') ? 2 : 1;
    assert.match(result.output, new RegExp(`files: ${files}$`, 'm'), page);
  }
});

test('every way to load a script by itself counts', async (t) => {
  for (const page of [
    '<script src="/a.js"></script>',
    "<script src='/a.js'></script>",
    '<script src=/a.js></script>',
    '<script src = "a.js"></script>',
    '<SCRIPT SRC="/a.js"></SCRIPT>',
    '<script\r\n\ttype="module"\n\tsrc="/a.js"\r\n></script>',
    '<script async src="/a.js"></script>',
    '<script src="/a.js" defer></script>',
    '<script/src="/a.js"></script>',
    '<script data-x=">" src="/a.js"></script>',
    '<!-- <script src="/a.js"></script> -->',
    '<link rel="modulepreload" href="/a.js">',
    '<LINK REL="ModulePreload" HREF="/a.js" />',
    '<link href="/a.js" as="script" rel="preload">',
    '<link rel="prefetch preload" as="Script" href="/a.js">',
    '<script src="/a.js" src="/gone.js"></script>',
    '<link rel="modulepreload" href="/a.js" href="/gone.js">',
  ]) {
    const result = await judgePage(t, page, { 'a.js': 'x' });

    assert.equal(result.status, 0, `${page}\n${result.output}`);
    assert.match(result.output, /files: 2$/m, page);
  }
});

test('a name with %20 is read as a space', async (t) => {
  const result = await judgePage(t, tag('/my%20theme.js'), { 'my theme.js': 'x' });

  assert.equal(result.status, 0, result.output);
  assert.match(result.output, /files: 2$/m);
});

test('what does not load a script by itself does not count', async (t) => {
  for (const page of [
    '<script>start();</script>',
    '<script data-src="/gone.js"></script>',
    '<link rel="prefetch" as="script" href="/gone.js">',
    '<link rel="stylesheet" href="/gone.css">',
    '<link rel="preload" as="style" href="/gone.css">',
    '<link rel="icon" href="/gone.svg" />',
    '<scripts src="/gone.js"></scripts>',
    '<script-loader src="/gone.js"></script-loader>',
    '<linked rel="modulepreload" href="/gone.js">',
    '<script data-x="<br" defer></script>',
  ]) {
    const result = await judgePage(t, page);

    assert.equal(result.status, 0, `${page}\n${result.output}`);
    assert.match(result.output, /files: 1$/m, page);
  }
});

test('a page that is not in the web folder cannot be judged', async (t) => {
  await cannotRun(t, { 'index.html': entry('a.js') }, /index\.html is not in the web folder/, { 'a.js': 'x' }, null);
});

async function pageCannotRun(t, page, reason) {
  const result = await judgePage(t, page);

  assert.equal(result.status, 2, `${page}\n${result.output}`);
  assert.match(result.output, /size check could not run/);
  assert.match(result.output, reason, page);
}

test('a tag that does not end or cannot be read cannot be judged', async (t) => {
  for (const page of [
    '<script src="/a.js"',
    '<script src="/a.js></script>',
    '<script',
    '<link rel="modulepreload" href="/a.js"',
    '<script ="x" src="/a.js"></script>',
  ]) {
    await pageCannotRun(t, page, /a (script|link) tag of index\.html cannot be read/);
  }
});

test('a base tag cannot be judged', async (t) => {
  for (const page of ['<base href="/sub/">', '<BASE target="_blank">']) {
    await pageCannotRun(t, page, /index\.html has a base tag/);
  }
});

test('an address with & or of another site cannot be judged', async (t) => {
  for (const address of [
    '/a.js?x=1&amp;y=2',
    '/&#97;.js',
    '//host.invalid/x.js',
    '//page.invalid.example/x.js',
    'https://host.invalid/x.js',
    'https:x.js',
    'http://page.invalid:1/x.js',
    'data:text/javascript,start()',
    '\\\\host.invalid\\x.js',
  ]) {
    await pageCannotRun(t, tag(address), /index\.html loads a file that cannot be judged/);
  }
});

test('a file of the page that is missing or leaves the web folder cannot be judged', async (t) => {
  await pageCannotRun(t, tag('/gone.js'), /gone\.js is not in the web folder/);
  await pageCannotRun(t, tag('/%zz.js'), /index\.html loads a file that cannot be judged/);

  const folders = await sample(t, { 'index.html': entry('a.js') }, { 'a.js': 'x' }, tag('..%2foutside.js'));
  await writeFile(join(folders.root, 'outside.js'), 'x');

  const result = judge(folders);

  assert.equal(result.status, 2, result.output);
  assert.match(result.output, /leaves the web folder/);
});

const news = 'src/modules/public/pages/NewsPage.tsx';

// A portal as the router builds it: every page and the admin layout load with import() from index.html.
const portal = (more = {}) => ({
  'index.html': entry('assets/index.js', { dynamicImports: [home, layout, dashboard] }),
  [home]: part('assets/home.js', { imports: ['index.html'] }),
  [layout]: part('assets/layout.js', { imports: ['index.html'] }),
  [dashboard]: part('assets/dashboard.js', { imports: ['index.html'] }),
  ...more,
});

async function judgePortal(t, more = {}, files = {}, page = '') {
  const built = {
    'assets/index.js': 'x',
    'assets/home.js': 'x',
    'assets/layout.js': 'brand("Parish website"),menu("Users and Roles")',
    'assets/dashboard.js': 'x',
    ...files,
  };
  return judge(await sample(t, portal(more), built, page));
}

const uses = (...imports) => part('assets/home.js', { imports: ['index.html', ...imports] });
const homeAdmin = (admin) => new RegExp(`${home} leads to admin code: ${admin}$`, 'm');

test('an import() of admin code in the files of index.html is allowed', async (t) => {
  const direct = await judgePortal(t);
  assert.equal(direct.status, 0, direct.output);
  assert.match(direct.output, /admin code: public files searched: 2, findings: 0/);

  const overRouter = await judgePortal(
    t,
    {
      'index.html': entry('assets/index.js', { imports: ['_router.js'], dynamicImports: [home] }),
      '_router.js': part('assets/router.js', { dynamicImports: [layout, dashboard] }),
    },
    { 'assets/router.js': 'x' },
  );
  assert.equal(overRouter.status, 0, overRouter.output);
});

test('a planted direct import of admin code in a public page fails', async (t) => {
  const result = await judgePortal(t, { [home]: uses(dashboard) });

  assert.equal(result.status, 1, result.output);
  assert.match(result.output, homeAdmin(dashboard));
});

test('a planted import of admin code over a shared file fails', async (t) => {
  const more = { [home]: uses('_shared.js'), '_shared.js': part('assets/shared.js', { imports: [layout] }) };

  const result = await judgePortal(t, more, { 'assets/shared.js': 'x' });

  assert.equal(result.status, 1, result.output);
  assert.match(result.output, homeAdmin(layout));
});

test('planted admin words in a shared file without a source name fail', async (t) => {
  for (const words of ['Parish website', 'Users and Roles']) {
    const more = { [home]: uses('_shared.js'), '_shared.js': part('assets/shared.js') };

    const result = await judgePortal(t, more, { 'assets/shared.js': `label("${words}")` });

    assert.equal(result.status, 1, result.output);
    assert.ok(result.output.includes(`${home} leads to the admin words "${words}" in assets/shared.js`), result.output);
  }
});

test('index.html cannot import admin code without import()', async (t) => {
  const more = { 'index.html': entry('assets/index.js', { imports: [layout], dynamicImports: [home] }) };

  const result = await judgePortal(t, more);

  assert.equal(result.status, 1, result.output);
  assert.match(result.output, new RegExp(`index\\.html leads to admin code: ${layout}$`, 'm'));
});

test('what a public page loads with import() is followed too', async (t) => {
  const later = 'src/components/Later.tsx';
  const page = part('assets/home.js', { imports: ['index.html'], dynamicImports: [later] });

  const toAdmin = await judgePortal(
    t,
    { [home]: page, [later]: part('assets/later.js', { dynamicImports: [dashboard] }) },
    { 'assets/later.js': 'x' },
  );
  assert.equal(toAdmin.status, 1, toAdmin.output);
  assert.match(toAdmin.output, homeAdmin(dashboard));

  const withWords = await judgePortal(
    t,
    { [home]: page, [later]: part('assets/later.js') },
    { 'assets/later.js': 'label("Parish website")' },
  );
  assert.equal(withWords.status, 1, withWords.output);
  assert.ok(withWords.output.includes(`${home} leads to the admin words "Parish website" in assets/later.js`));
});

test('every public page is a start, also one that nothing else names', async (t) => {
  const more = { [news]: part('assets/news.js', { imports: [dashboard] }) };

  const result = await judgePortal(t, more, { 'assets/news.js': 'x' });

  assert.equal(result.status, 1, result.output);
  assert.match(result.output, new RegExp(`${news} leads to admin code: ${dashboard}$`, 'm'));
});

test('a public page inside the first load of index.html cannot import() admin code', async (t) => {
  const more = {
    'index.html': entry('assets/index.js', { imports: [news], dynamicImports: [home, layout, dashboard] }),
    [news]: part('assets/news.js', { dynamicImports: [dashboard] }),
  };

  const result = await judgePortal(t, more, { 'assets/news.js': 'x' });

  assert.equal(result.status, 1, result.output);
  assert.match(result.output, new RegExp(`${news} leads to admin code: ${dashboard}$`, 'm'));
});

test('admin words in a script that index.html loads by itself fail', async (t) => {
  const result = await judgePortal(t, {}, { 'theme.js': 'label("Users and Roles")' }, tag('/theme.js'));

  assert.equal(result.status, 1, result.output);
  assert.ok(result.output.includes('index.html leads to the admin words "Users and Roles" in theme.js'), result.output);
});

test('admin code in public files shows also when the sizes cannot be judged', async (t) => {
  const manifest = { 'index.html': entry('a.js'), [home]: part('b.js', { imports: [layout] }), [layout]: part('c.js') };

  const result = judge(await sample(t, manifest, { 'a.js': 'x', 'b.js': 'x', 'c.js': 'x' }));

  assert.equal(result.status, 2, result.output);
  assert.match(result.output, homeAdmin(layout));
  assert.match(result.output, /size check could not run/);
});

test('a list of later imports with an unknown shape cannot be judged', async (t) => {
  for (const dynamicImports of ['_a.js', [7]]) {
    await cannotRun(t, { 'index.html': entry('a.js', { dynamicImports }) }, /unknown shape/);
  }
});

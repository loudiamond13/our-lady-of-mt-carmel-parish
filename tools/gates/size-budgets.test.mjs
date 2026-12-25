import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { adminEntry, checkSizes, firstLoad, run } from './size-budgets.mjs';

const script = fileURLToPath(new URL('./size-budgets.mjs', import.meta.url));

const entry = (file, more = {}) => ({ file, isEntry: true, ...more });
const part = (file, more = {}) => ({ file, ...more });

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
    await put(join(report, '.vite/manifest.json'), typeof manifest === 'string' ? manifest : JSON.stringify(manifest));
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
  assert.match(result.output, /public \(index\.html\): 150\.0 KB of first-load JavaScript, limit 150 KB, files: 1/);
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

test('no admin entry is named today', () => {
  assert.equal(adminEntry, null);
});

test('a named admin entry has the limit of 250000 bytes', async (t) => {
  const manifest = { 'index.html': entry('assets/index.js'), 'admin.html': entry('assets/admin.js') };
  const check = async (size) => {
    const files = { 'assets/index.js': randomBytes(1000), 'assets/admin.js': packed(size) };
    const { report, web } = await sample(t, manifest, files);
    return checkSizes({ report, web, admin: 'admin.html' });
  };

  const atLimit = await check(250_000);
  assert.deepEqual(atLimit.findings, []);
  const measured = atLimit.sizes.map(({ page, bytes, limit }) => ({ page, bytes, limit }));
  assert.deepEqual(measured, [
    { page: 'public', bytes: gzipSync(randomBytes(1000)).length, limit: 150_000 },
    { page: 'admin', bytes: 250_000, limit: 250_000 },
  ]);

  const over = await check(250_001);
  assert.deepEqual(over.findings, ['admin first load is over the limit']);
});

test('a named admin entry that is not in the manifest cannot be judged', async (t) => {
  const { report, web } = await sample(t, { 'index.html': entry('a.js') }, { 'a.js': 'x' });

  assert.throws(() => checkSizes({ report, web, admin: 'admin.html' }), /no admin\.html entry/);
});

test('an admin page with no named entry is a finding', async (t) => {
  for (const key of ['src/modules/admin/pages/Dashboard.tsx', 'admin/index.html']) {
    const manifest = { 'index.html': entry('a.js'), [key]: part('b.js') };

    const result = judge(await sample(t, manifest, { 'a.js': 'x', 'b.js': 'x' }));

    assert.equal(result.status, 1, `${key}\n${result.output}`);
    assert.match(result.output, /name the admin entry/);
  }
});

test('a folder that only starts with admin is not an admin page', async (t) => {
  const manifest = { 'index.html': entry('a.js'), 'src/modules/administration/List.tsx': part('b.js') };

  const result = judge(await sample(t, manifest, { 'a.js': 'x', 'b.js': 'x' }));

  assert.equal(result.status, 0, result.output);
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
    assert.match(result.output, new RegExp(`files: ${files}$`), page);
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
    assert.match(result.output, /files: 2$/, page);
  }
});

test('a name with %20 is read as a space', async (t) => {
  const result = await judgePage(t, tag('/my%20theme.js'), { 'my theme.js': 'x' });

  assert.equal(result.status, 0, result.output);
  assert.match(result.output, /files: 2$/);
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
    assert.match(result.output, /files: 1$/, page);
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

// Trial only: one skipped script test must fail the run.
test('left out on purpose', { skip: 'trial' }, () => {});

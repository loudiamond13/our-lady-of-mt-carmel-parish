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
async function sample(t, manifest, files = {}) {
  const root = await mkdtemp(join(tmpdir(), 'olmcp-size-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const report = join(root, 'report');
  const web = join(root, 'web');
  await mkdir(report);
  await mkdir(web);
  if (manifest !== undefined) {
    await put(join(report, '.vite/manifest.json'), typeof manifest === 'string' ? manifest : JSON.stringify(manifest));
  }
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
  assert.match(result.output, /public \(index\.html\): 150\.0 KB of first-load JavaScript in 1 files?, limit 150 KB/);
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

async function cannotRun(t, manifest, reason, files = { 'a.js': 'x' }) {
  const result = judge(await sample(t, manifest, files));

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

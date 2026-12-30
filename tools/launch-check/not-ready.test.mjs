import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const script = fileURLToPath(new URL('./not-ready.mjs', import.meta.url));
const realClient = fileURLToPath(new URL('../../olmcp.client', import.meta.url));

const publicFile = 'src/core/routes/pageList.ts';
const adminFile = 'src/modules/admin/pages/adminPageList.ts';

const listOf = (name, pages) => `export const ${name}: readonly object[] = ${JSON.stringify(pages)};\n`;
const page = (address, ready) => ({ address, ready });

const publicPages = [page('/', true), page('/news', false), page('/give', false)];
const adminPages = [page('/admin', false)];

function check(client) {
  const result = spawnSync(process.execPath, [script, ...(client ? [client] : [])], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: 60_000,
  });
  return { status: result.status, listed: result.stdout.split('\n').filter(Boolean), said: result.stderr };
}

// A client folder with the two lists. A text is written as it is, and nothing means no file.
async function clientWith(t, publicList, adminList) {
  const client = await mkdtemp(join(tmpdir(), 'olmcp-launch-'));
  t.after(() => rm(client, { recursive: true, force: true }));
  await writeFile(join(client, 'package.json'), '{ "type": "module" }');
  for (const [file, name, list] of [
    [publicFile, 'pageList', publicList],
    [adminFile, 'adminPageList', adminList],
  ]) {
    if (list === undefined) continue;
    await mkdir(dirname(join(client, file)), { recursive: true });
    await writeFile(join(client, file), typeof list === 'string' ? list : listOf(name, list));
  }
  return client;
}

test('each address that is not ready is printed, from both lists, and the check fails', async (t) => {
  const { status, listed, said } = check(await clientWith(t, publicPages, adminPages));

  assert.deepEqual(listed, ['/news', '/give', '/admin']);
  assert.equal(status, 1);
  assert.match(said, /^3 pages are not ready\./);
});

test('one page that is left is enough to fail', async (t) => {
  const { status, listed, said } = check(await clientWith(t, [page('/', true)], adminPages));

  assert.deepEqual(listed, ['/admin']);
  assert.equal(status, 1);
  assert.match(said, /^1 page is not ready\./);
});

test('with none left the check passes', async (t) => {
  const { status, listed, said } = check(await clientWith(t, [page('/', true)], [page('/admin', true)]));

  assert.deepEqual(listed, []);
  assert.equal(said, '');
  assert.equal(status, 0);
});

const notJudged = [
  ['an empty public list', [], adminPages],
  ['an empty admin list', publicPages, []],
  ['a missing public list', undefined, adminPages],
  ['a missing admin list', publicPages, undefined],
  ['a list that is not valid code', 'export const pageList = [', adminPages],
  ['a file without the list', 'export const other = [];\n', adminPages],
  ['a list that is not a list', 'export const pageList = 3;\n', adminPages],
  ['an entry without the mark', [{ address: '/news' }], adminPages],
  ['a mark that is not yes or no', publicPages, [{ address: '/admin', ready: 'no' }]],
  ['an entry without an address', [{ ready: false }], adminPages],
  ['an entry that is nothing', [null], adminPages],
];

for (const [what, publicList, adminList] of notJudged) {
  test(`${what} cannot be judged`, async (t) => {
    const client = await clientWith(t, publicList, adminList);

    const { status, listed, said } = check(client);

    assert.equal(status, 2);
    assert.deepEqual(listed, []);
    assert.match(said, /^launch check could not run: /);
    // An error of Node holds the full path, which must not reach a log.
    assert.ok(!said.includes('olmcp-launch-'), said);
  });
}

// Node reads the two lists of the client as they are.
test('the lists of the app are read, and what they mark as not ready is printed', async () => {
  const read = async (file, name) => (await import(pathToFileURL(join(realClient, file))))[name];
  const pages = [...(await read(publicFile, 'pageList')), ...(await read(adminFile, 'adminPageList'))];
  const left = pages.filter(({ ready }) => ready !== true).map(({ address }) => address);

  const { status, listed } = check();

  assert.deepEqual(listed, left);
  assert.equal(status, left.length > 0 ? 1 : 0);
});

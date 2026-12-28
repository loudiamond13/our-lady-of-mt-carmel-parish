// Proves the keep rules with the real Web Deploy, between temporary folders of this machine
// (D-257, D-304). It needs Windows and the program, so it is not a *.test.mjs file.
// Usage: node --test tools/deploy/keep-rules.check.mjs
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  statSync,
  utimesSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { after, test } from 'node:test';
import { judgeListing, webDeploy } from './web-deploy.mjs';

const keepList = JSON.parse(readFileSync(new URL('./keep-list.json', import.meta.url), 'utf8'));
const page = 'app_offline.htm';
const missing = 'Web Deploy is not on this machine.';
const nothing = { added: 0, changed: 0, removed: 0 };

// No skip: without the program nothing is proven.
function requireProgram(deploy) {
  if (!deploy.installed()) throw new Error(missing);
}
requireProgram(webDeploy());

// Every folder the program is given is made here, and only these are removed.
const made = [];
function newFolder() {
  const folder = realpathSync.native(mkdtempSync(join(tmpdir(), 'olmcp-keep-')));
  made.push(folder);
  return folder;
}
after(() => {
  for (const folder of made) rmSync(folder, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 });
});

const isOurs = (path) => made.some((folder) => path === folder || path.startsWith(folder + sep));

// A sync removes files in its target. So the program starts only with these options and with paths
// inside the folders made here: never a host, a login or a settings file.
const plainOption = /^-(verb:(sync|delete|dump)|useChecksum|whatif|skip:(Directory|File)="[^"]*")$/;
function guarded(start) {
  return (program, args, options) => {
    for (const arg of args) {
      const path = /^-(?:source|dest):contentPath="([^"]*)"$/.exec(arg)?.[1];
      const allowed = path === undefined ? plainOption.test(arg) : isOurs(resolve(path));
      if (!allowed) throw new Error('The check does not start Web Deploy with this.');
    }
    return start(program, args, options);
  };
}

const realStart = guarded((program, args, options) => spawn(program, args, options));
const deploy = webDeploy({ start: realStart });

// The planted mistake: the same start with the keep rule of one name left out.
function without(name) {
  const rule = `${name.replaceAll('.', '\\.')}$"`;
  return (program, args, options) => {
    const left = args.filter((arg) => !(arg.startsWith('-skip:') && arg.endsWith(rule)));
    assert.equal(args.length - left.length, 1, `there is not one rule for ${name}`);
    return realStart(program, left, options);
  };
}

function write(folder, files) {
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(folder, path)), { recursive: true });
    writeFileSync(join(folder, path), text);
  }
}

// Every file below a folder, as { path: content }.
function filesIn(folder) {
  const entries = readdirSync(folder, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile());
  return Object.fromEntries(
    entries.map((entry) => {
      const path = join(entry.parentPath, entry.name);
      return [relative(folder, path).replaceAll('\\', '/'), readFileSync(path, 'utf8')];
    }),
  );
}

// What a deploy must leave alone: the files the plan names, and one for every name on the list.
const kept = {
  'logs/a.log': 'a log line',
  'keep/marker.txt': 'the marker',
  'keep/inner/key.xml': 'a file in a folder inside keep',
  ...Object.fromEntries(keepList.map((name) => [`${name}/from-the-list.txt`, `kept by the name ${name}`])),
  [page]: 'the offline page',
};
const sent = { 'web.config': 'new settings', 'same.txt': 'same content', 'assets/new.js': 'new script' };
const old = { 'old.txt': 'old', 'old-folder/a.js': 'a', 'old-folder/deeper/b.js': 'b' };
const longAgo = new Date('2020-01-01T00:00:00Z');

// A new package, and a site folder as an earlier deploy and the app left it.
function newSite() {
  const source = newFolder();
  const target = newFolder();
  write(source, sent);
  write(target, { ...kept, ...old, 'web.config': 'old settings', 'same.txt': sent['same.txt'] });
  utimesSync(join(target, 'same.txt'), longAgo, longAgo);
  return { source, target, where: { folder: target } };
}

// What the copy of a deploy must do. Run as it is, and again with each keep rule taken away.
async function syncKeeps(web) {
  const { source, target, where } = newSite();
  const counted = await web.sync(where, source);
  const now = filesIn(target);
  for (const [path, text] of Object.entries(kept)) assert.equal(now[path], text, `${path} was not kept`);
  assert.deepEqual(now, { ...kept, ...sent });
  assert.deepEqual(counted, { added: 1, changed: 1, removed: 3 });
}

// A dry listing of a package with one new file, against a site folder with these files.
async function dryListing(files) {
  const source = newFolder();
  const target = newFolder();
  write(source, { 'new.txt': 'new' });
  write(target, files);
  const listing = await deploy.list({ folder: target }, source);
  assert.deepEqual(filesIn(target), files);
  return listing;
}

const deletedInTotal = (listing) => Number(/^Total changes: \d+ \(\d+ added, (\d+) deleted,/m.exec(listing)?.[1]);

test('without the program the check ends with an error that says so', () => {
  assert.throws(() => requireProgram(webDeploy({ exists: () => false })), { message: missing });
});

test('the program is started only for folders made here, with no host and no login', () => {
  const started = [];
  const start = guarded((program, args) => started.push(args));
  const inside = `contentPath="${newFolder()}"`;
  const outside = `contentPath="${tmpdir()}"`;
  for (const args of [
    [`-source:${inside}`, `-dest:${outside}`],
    [`-source:${outside}`, `-dest:${inside}`],
    [`-dest:contentPath="${join(made[0], '..')}"`],
    [`-dest:${inside},computerName="host.invalid"`],
    [`-dest:${inside},publishSettings="${join(made[0], 'host.PublishSettings')}"`],
    ['-allowUntrusted'],
  ]) {
    assert.throws(() => start('msdeploy', args), /does not start/, args.join(' '));
  }
  assert.equal(started.length, 0);
  start('msdeploy', ['-verb:sync', `-source:${inside}`, `-dest:${inside}`, '-whatif']);
  assert.equal(started.length, 1);
});

test('a sync removes old files and keeps logs, keep and the offline page', async () => {
  await syncKeeps(deploy);
});

test('a file with the same content but another time is not sent again', async () => {
  const { source, target, where } = newSite();
  await deploy.sync(where, source);
  assert.equal(statSync(join(target, 'same.txt')).mtimeMs, longAgo.getTime());
});

test('the dry listing names the old file as a removal and changes nothing', async () => {
  const { source, target, where } = newSite();
  const before = filesIn(target);
  const listing = await deploy.list(where, source);
  assert.ok(listing.includes(`Info: Deleting file (${join(target, 'old.txt')}).`));
  assert.deepEqual(filesIn(target), before);
  assert.equal(statSync(join(target, 'same.txt')).mtimeMs, longAgo.getTime());
  assert.deepEqual(judgeListing(listing, 100), { added: 1, changed: 1, removed: 3 });
});

test('the judge understands the real listing of one removed file', async () => {
  const listing = await dryListing({ 'old.txt': 'old' });
  assert.equal(deletedInTotal(listing), 1);
  assert.deepEqual(judgeListing(listing, 100), { added: 1, changed: 0, removed: 1 });
});

test('the judge counts each file of a removed folder', async () => {
  const listing = await dryListing({ 'gone/a.js': 'a', 'gone/b.js': 'b', 'gone/deeper/c.js': 'c' });
  // The program's total counts the two folders too.
  assert.equal(deletedInTotal(listing), 5);
  assert.deepEqual(judgeListing(listing, 6), { added: 1, changed: 0, removed: 3 });
  assert.throws(() => judgeListing(listing, 5), {
    message: 'The dry listing removes 3 files, too many for a package of 5.',
  });
});

for (const name of [...keepList, page]) {
  test(`without the keep rule for ${name}, the same check fails and the judge stops`, async () => {
    const broken = webDeploy({ start: without(name) });
    // The check must fail because a kept file is gone, not for another reason.
    await assert.rejects(syncKeeps(broken), (error) => {
      const [first] = error.message.split('\n');
      return first.startsWith(name) && first.endsWith(' was not kept');
    });

    const { source, where } = newSite();
    const listing = await broken.list(where, source);
    assert.throws(() => judgeListing(listing, 100), { message: 'The dry listing removes something that must stay.' });
  });
}

test('put sends one file, and counts one file', async () => {
  const local = join(newFolder(), page);
  const target = newFolder();
  const where = { folder: target };
  copyFileSync(new URL(`./${page}`, import.meta.url), local);

  assert.deepEqual(await deploy.put(where, local, page), { added: 1, changed: 0, removed: 0 });
  assert.deepEqual(filesIn(target), { [page]: readFileSync(local, 'utf8') });
  assert.deepEqual(await deploy.put(where, local, page), nothing);

  writeFileSync(local, 'another page');
  assert.deepEqual(await deploy.put(where, local, page), { added: 0, changed: 1, removed: 0 });
  assert.deepEqual(filesIn(target), { [page]: 'another page' });
});

test('has finds a file, also inside keep, and says no for one that is not there', async () => {
  const { where } = newSite();
  assert.equal(await deploy.has(where, 'keep/marker.txt'), true);
  assert.equal(await deploy.has(where, page), true);
  for (const path of ['keep/none.txt', 'none.txt', 'none/none.txt']) {
    assert.equal(await deploy.has(where, path), false, path);
  }
  // As on a first deploy: no folder keep yet.
  assert.equal(await deploy.has({ folder: newFolder() }, 'keep/marker.txt'), false);
});

test('remove takes away the offline page only, also when it is gone already', async () => {
  const { target, where } = newSite();
  const { [page]: removed, ...rest } = filesIn(target);
  assert.ok(removed);

  assert.deepEqual(await deploy.remove(where, page), { added: 0, changed: 0, removed: 1 });
  assert.deepEqual(filesIn(target), rest);
  assert.equal(await deploy.has(where, page), false);
  assert.deepEqual(await deploy.remove(where, page), nothing);
  assert.deepEqual(filesIn(target), rest);
  assert.deepEqual(await deploy.remove({ folder: newFolder() }, page), nothing);
});

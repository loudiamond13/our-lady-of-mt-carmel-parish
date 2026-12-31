// Unpacks sample packages for real, so it needs PowerShell and both scanners in tools/bin.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash, randomInt } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync, writeSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { crc32 } from 'node:zlib';
import { run } from './download-package.mjs';

// Ends the process at any try to start gh, so no catch block can hide it.
const guard = `data:text/javascript,${encodeURIComponent(`
  import childProcess from 'node:child_process';
  import { syncBuiltinESMExports } from 'node:module';
  for (const name of ['spawn', 'spawnSync', 'exec', 'execSync', 'execFile', 'execFileSync']) {
    const real = childProcess[name];
    childProcess[name] = (command, ...rest) => {
      if (/(^|[\\\\/"])gh(\\.exe|\\.cmd)?("|\\s|$)/i.test(String(command))) {
        process.stderr.write('A TEST TRIED TO START THE REAL GH\\n');
        process.exit(97);
      }
      return real(command, ...rest);
    };
  }
  syncBuiltinESMExports();
`)}`;
await import(guard);

const script = fileURLToPath(new URL('./download-package.mjs', import.meta.url));
const repo = 'example-owner/example-repo';
const commit = 'a'.repeat(40);
const name = `olmcp-${commit}`;

const settings = '{\n  "AllowedHosts": "*"\n}\n';
const webConfig =
  '<configuration><system.webServer><security><requestFiltering><hiddenSegments>' +
  '<add segment="logs" /><add segment="keep" />' +
  '</hiddenSegments></requestFiltering></security></system.webServer></configuration>\n';
const goodFiles = {
  'app/OLMCP.Server.exe': 'words\n',
  'app/OLMCP.Server.dll': 'words\n',
  'app/OLMCP.Server.deps.json': 'words\n',
  'app/coreclr.dll': 'words\n',
  'app/Microsoft.Data.SqlClient.dll': 'words\n',
  'app/appsettings.json': settings,
  'app/web.config': webConfig,
  'app/wwwroot/index.html': 'words\n',
  'app/wwwroot/assets/index-Ab12.js': 'words\n',
  'database/migrations.sql': 'words\n',
  'THIRD-PARTY-NOTICES.txt': 'words\n',
};

// A zip with the files stored as they are.
function zipOf(files) {
  const parts = [];
  const list = [];
  let at = 0;
  for (const [path, content] of Object.entries(files)) {
    const file = Buffer.from(path);
    const data = Buffer.from(content);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt32LE(crc32(data), 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(file.length, 26);
    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0);
    entry.writeUInt16LE(20, 4);
    entry.writeUInt16LE(20, 6);
    local.copy(entry, 16, 14, 26);
    entry.writeUInt16LE(file.length, 28);
    entry.writeUInt32LE(at, 42);
    parts.push(local, file, data);
    list.push(entry, file);
    at += local.length + file.length + data.length;
  }
  const directory = Buffer.concat(list);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(list.length / 2, 8);
  end.writeUInt16LE(list.length / 2, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, directory, end]);
}

const digestOf = (bytes) => `sha256:${createHash('sha256').update(bytes).digest('hex')}`;

// GitHub's three lists, for a commit whose package has this digest.
function github(digest, artifacts) {
  const aRun = (id) => ({
    id,
    head_sha: commit,
    head_branch: 'main',
    event: 'push',
    status: 'completed',
    conclusion: 'success',
    run_started_at: '2030-01-10T11:00:00Z',
  });
  const found = artifacts ?? [{ id: 31, name, expired: false, digest, workflow_run: { head_sha: commit } }];
  return (method, path) => {
    const [key, entries] = path.includes('/artifacts?')
      ? ['artifacts', found]
      : ['workflow_runs', [aRun(path.includes('/ci.yml/') ? 11 : 22)]];
    return { status: 200, body: { total_count: entries.length, [key]: entries } };
  };
}

// The stand-in for gh writes `bytes` where the script sends its output. Every other program is real.
function setUp(t, { files = goodFiles, bytes = zipOf(files), digest = digestOf(bytes), call, unpack } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'olmcp-download-test-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'OLMCP.Server'));
  writeFileSync(join(root, 'OLMCP.Server', 'appsettings.json'), settings);
  const into = join(root, 'ready package');

  const calls = [];
  const execute = (program, args, options) => {
    calls.push({ program, args, options });
    if (program !== 'gh') return unpack ? unpack() : spawnSync(program, args, options);
    if (call) return call(options);
    writeSync(options.stdio[1], bytes);
    return { status: 0, stderr: '' };
  };

  const download = (more = {}) => {
    const lines = [];
    const errors = [];
    const status = run(more.args ?? [into], {
      commit,
      origin: () => `https://github.com/${repo}.git`,
      gh: github(digest, more.artifacts),
      execute,
      root,
      scan: more.scan,
      log: (line) => lines.push(line),
      error: (line) => errors.push(line),
    });
    return { status, lines, errors };
  };
  return { root, into, calls, download };
}

const programs = (calls) => calls.map(({ program }) => program.replace(/^(powershell\.exe|pwsh)$/, 'powershell'));

// The folder of the download is new for each run, and it is gone afterwards.
function assertZipGone(calls) {
  const { cwd } = calls[0].options;
  assert.ok(cwd.startsWith(join(tmpdir(), 'olmcp-deploy-')), cwd);
  assert.equal(existsSync(cwd), false, 'the folder with the zip is still there');
}

function stops(t, given, status, errors, started = ['gh']) {
  const { into, calls, download } = setUp(t, given);
  const result = download();

  assert.deepEqual(result, { status, lines: [], errors });
  assert.deepEqual(programs(calls), started);
  assert.equal(existsSync(into), false, 'something was left to deploy');
  assertZipGone(calls);
}

const filesIn = (folder) =>
  readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name).slice(folder.length + 1).replaceAll('\\', '/'))
    .sort();

test('an unchanged package is unpacked byte for byte and checked with the real scanners', (t) => {
  const { into, calls, download } = setUp(t);
  const size = Object.values(goodFiles).reduce((sum, content) => sum + Buffer.byteLength(content), 0);

  assert.deepEqual(download(), {
    status: 0,
    lines: [`the package is ready: ${Object.keys(goodFiles).length} files, ${size} bytes`],
    errors: [],
  });
  assert.deepEqual(filesIn(into), Object.keys(goodFiles).sort());
  for (const [path, content] of Object.entries(goodFiles)) {
    assert.equal(readFileSync(join(into, path), 'utf8'), content, path);
  }
  assertZipGone(calls);
});

test('the zip is asked from github.com and goes straight into a file', (t) => {
  const { calls, download } = setUp(t);

  download();

  const [gh, shell] = calls;
  assert.equal(gh.program, 'gh');
  assert.deepEqual(gh.args, ['api', '--hostname', 'github.com', `repos/${repo}/actions/artifacts/31/zip`]);
  assert.equal(typeof gh.options.stdio[1], 'number');
  assert.equal(gh.options.stdio[0], 'ignore');
  assert.equal(gh.options.timeout, 600_000);
  // The paths are handed over beside the fixed command, never inside it.
  assert.ok(!shell.args.join(' ').includes('olmcp-'), shell.args.join(' '));
  assert.deepEqual(
    Object.keys(shell.options.env).filter((key) => /^psmodulepath$/i.test(key)),
    [],
  );
});

test('one changed byte stops the deploy before anything is unpacked', (t) => {
  const changed = zipOf(goodFiles);
  changed[40] ^= 1;

  stops(t, { bytes: changed, digest: digestOf(zipOf(goodFiles)) }, 1, [
    'The downloaded package is not the one that CI made: its digest differs.',
  ]);
});

test('an empty download stops the deploy', (t) => {
  stops(t, { bytes: Buffer.alloc(0) }, 2, ['the package could not be checked: the download of the package is empty']);
});

test('a failed download stops the deploy, and only its HTTP number is shown', (t) => {
  const failing = (stderr) => () => ({ status: 1, stderr });

  stops(t, { call: failing('gh: Gone (HTTP 410) https://example.invalid/x?sig=fake') }, 2, [
    'the package could not be checked: the package could not be downloaded (HTTP 410)',
  ]);
  stops(t, { call: failing('Get "https://example.invalid/x?sig=fake": refused') }, 2, [
    'the package could not be checked: the package could not be downloaded',
  ]);
  stops(t, { call: () => ({ error: new Error('example'), status: null }) }, 2, [
    'the package could not be checked: the package could not be downloaded',
  ]);
});

test('a download that takes too long stops the deploy', (t) => {
  const slow = (options) =>
    spawnSync(process.execPath, ['-e', 'setTimeout(() => {}, 60_000)'], { ...options, timeout: 200 });

  stops(t, { call: slow }, 2, ['the package could not be checked: the download took too long']);
});

test('a finding of the content check stops the deploy and leaves nothing', (t) => {
  const files = { ...goodFiles, 'app/appsettings.Production.json': '{}\n' };

  stops(
    t,
    { files },
    1,
    ['"app/appsettings.Production.json": not allowed in the package', 'The content check refused the package.'],
    ['gh', 'powershell'],
  );
});

test('a zip entry that leaves the folder is refused before unpacking', (t) => {
  const wrong = [
    '../outside.txt',
    'app/../../outside.txt',
    'app\\..\\..\\outside.txt',
    '/outside.txt',
    '\\outside.txt',
    'C:/outside.txt',
    'app/.. /outside.txt',
    'app/file.txt:stream',
  ];
  for (const path of wrong) {
    stops(t, { files: { ...goodFiles, [path]: 'words\n' } }, 1, [
      'The package holds a path that leaves its folder.',
    ]);
  }
});

test('a file that is not a readable zip is refused', (t) => {
  const zip = zipOf(goodFiles);
  const hiddenEntry = Buffer.from(zip);
  hiddenEntry.writeUInt16LE(1, hiddenEntry.length - 12);

  for (const bytes of [Buffer.from('not a zip'), zip.subarray(0, zip.length - 3), hiddenEntry]) {
    stops(t, { bytes }, 1, ['The package is not a zip that this script can read.']);
  }
});

test('a package that cannot be unpacked stops the deploy and leaves nothing', (t) => {
  const failing = () => ({ status: 1, stderr: 'example' });

  stops(
    t,
    { unpack: failing },
    2,
    ['the package could not be checked: the package could not be unpacked'],
    ['gh', 'powershell'],
  );
});

test('a refusal of the lookup downloads nothing', (t) => {
  const { into, calls, download } = setUp(t);

  assert.deepEqual(download({ artifacts: [] }), {
    status: 1,
    lines: [],
    errors: ['CI made no package for this commit.'],
  });
  assert.deepEqual(calls, []);
  assert.equal(existsSync(into), false);
});

test('a folder that holds something is left as it is', (t) => {
  const { into, calls, download } = setUp(t);
  mkdirSync(into);
  writeFileSync(join(into, 'old.txt'), 'words\n');

  for (const args of [[into], [join(into, 'old.txt')], [], [''], [into, into]]) {
    assert.deepEqual(download({ args }), {
      status: 2,
      lines: [],
      errors: ['the package could not be checked: name one new or empty folder for the package'],
    });
  }
  assert.deepEqual(calls, []);
  assert.deepEqual(filesIn(into), ['old.txt']);
});

test('the script runs and refuses a wrong commit id', (t) => {
  const { into } = setUp(t);
  const result = spawnSync(process.execPath, ['--import', guard, script, into], {
    encoding: 'utf8',
    env: { ...process.env, DEPLOY_COMMIT: 'main' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  assert.equal(result.status, 1, result.stderr);
  assert.equal(result.stderr.trim(), 'Give the full commit id: 40 small hex letters.');
});

// The names of the scanners that a download asks for.
function scannersUsed(t, ...choice) {
  const { into, download } = setUp(t);
  const used = [];
  const scan = (scanner) => {
    used.push(scanner);
    return [];
  };
  const { status, errors } = download({ args: [into, ...choice], scan });
  return { status, errors, used };
}

test('D-325: with no choice both scanners check the downloaded package', (t) => {
  assert.deepEqual(scannersUsed(t), { status: 0, errors: [], used: ['betterleaks', 'gitleaks'] });
});

test('D-325: betterleaks alone checks the downloaded package when it is asked for by name', (t) => {
  assert.deepEqual(scannersUsed(t, 'betterleaks'), { status: 0, errors: [], used: ['betterleaks'] });
});

test('D-325: with betterleaks alone, a planted value still stops the deploy', (t) => {
  // Built at run time so that no secret-looking text is stored in this file.
  const value = Array.from({ length: 32 }, () => `${'bcdfghjkqz'[randomInt(10)]}${randomInt(10)}`).join('');
  const files = { ...goodFiles, 'database/migrations.sql': `-- ${['api', 'key'].join('_')} = "${value}"\n` };
  const { into, download } = setUp(t, { files });

  const { status, errors } = download({ args: [into, 'betterleaks'] });

  assert.equal(status, 1, errors.join('\n'));
  assert.match(errors.join('\n'), /^betterleaks: \S+ in "database\/migrations\.sql"$/m);
  assert.doesNotMatch(errors.join('\n'), /gitleaks/);
  assert.equal(existsSync(into), false, 'something was left to deploy');
});

test('D-325: an unknown or empty scanner choice stops with 2 before anything is downloaded', (t) => {
  const { into, calls, download } = setUp(t);

  for (const choice of [[''], ['gitleaks'], ['both'], ['BetterLeaks'], ['betterleaks', 'gitleaks']]) {
    const { status, lines, errors } = download({ args: [into, ...choice] });

    assert.equal(status, 2, JSON.stringify(choice));
    assert.deepEqual(lines, []);
    assert.match(errors.join('\n'), /^the package could not be checked: /, JSON.stringify(choice));
  }
  assert.deepEqual(calls, []);
  assert.equal(existsSync(into), false);
});

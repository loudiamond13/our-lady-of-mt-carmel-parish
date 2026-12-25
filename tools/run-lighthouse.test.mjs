// No Lighthouse and no browser: these tests also run where the client packages are not installed.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { run, runNode } from './run-lighthouse.mjs';

const script = fileURLToPath(new URL('./run-lighthouse.mjs', import.meta.url));
const scratch = mkdtempSync(join(tmpdir(), 'lighthouse-run-test-'));
after(() => rmSync(scratch, { recursive: true, force: true }));

const address = 'https://127.0.0.1:7218/';
const commandLine = join(scratch, 'cli.js');
const browser = join(scratch, 'chromium');
writeFileSync(browser, '');

let folders = 0;
const newFolder = () => join(scratch, `reports-${++folders}`);

const outputPath = (args) => args.find((arg) => arg.startsWith('--output-path=')).slice('--output-path='.length);

// The program, the lookups and the console are stand-ins. A run writes its report a moment after its start.
function fakes({ codes = [], env = {} } = {}) {
  const seen = { events: [], starts: [], said: [] };
  const parts = {
    commandLine: () => commandLine,
    browser: () => browser,
    env,
    runNode: async (args, childEnv) => {
      const number = seen.starts.push({ args, env: childEnv });
      seen.events.push(`start ${number}`);
      await new Promise((later) => setImmediate(later));
      writeFileSync(outputPath(args), '{}');
      seen.events.push(`end ${number}`);
      return number <= codes.length ? codes[number - 1] : 0;
    },
    say: (line) => seen.said.push(line),
  };
  return { seen, parts };
}

async function refuses(args, options, why, change = {}) {
  const { seen, parts } = fakes(options);
  assert.equal(await run(args, { ...parts, ...change }), 2);
  assert.match(seen.said.join('\n'), why);
  return seen;
}

test('five runs are made, one after the other, and each writes its own report', async () => {
  const folder = newFolder();
  const { seen, parts } = fakes();

  assert.equal(await run([address, folder], parts), 0);

  const oneAfterTheOther = [1, 2, 3, 4, 5].flatMap((number) => [`start ${number}`, `end ${number}`]);
  assert.deepEqual(seen.events, oneAfterTheOther);
  assert.deepEqual(readdirSync(folder).sort(), ['1.json', '2.json', '3.json', '4.json', '5.json']);
  assert.deepEqual(seen.said, []);
});

test('each run asks for the four scores of a phone, with no error report to Google', async () => {
  const folder = newFolder();
  const { seen, parts } = fakes();

  await run([address, folder], parts);

  assert.equal(seen.starts.length, 5);
  for (const [at, { args }] of seen.starts.entries()) {
    assert.deepEqual(args, [
      commandLine,
      address,
      '--output=json',
      `--output-path=${join(folder, `${at + 1}.json`)}`,
      '--only-categories=performance,accessibility,best-practices,seo',
      '--no-enable-error-reporting',
      '--quiet',
      '--chrome-flags=--headless=new --ignore-certificate-errors',
    ]);
  }
});

test('the browser of Playwright is used, beside the settings that were there', async () => {
  const env = { PATH: 'somewhere', CHROME_PATH: 'another browser' };
  const { seen, parts } = fakes({ env });

  await run([address, newFolder()], parts);

  assert.deepEqual(seen.starts[0]?.env, { PATH: 'somewhere', CHROME_PATH: browser });
  assert.deepEqual(env, { PATH: 'somewhere', CHROME_PATH: 'another browser' });
});

test('only in CI does the browser run without its sandbox', async () => {
  const { seen, parts } = fakes({ env: { CI: 'true' } });

  await run([address, newFolder()], parts);

  assert.equal(
    seen.starts[0]?.args.at(-1),
    '--chrome-flags=--headless=new --ignore-certificate-errors --no-sandbox',
  );
});

test('a relative folder is read from where the script runs', async () => {
  const { seen, parts } = fakes();
  parts.runNode = async (args) => {
    seen.starts.push({ args });
    return 1;
  };
  const folder = join(scratch, 'relative');

  const before = process.cwd();
  process.chdir(scratch);
  try {
    await run([address, 'relative'], parts);
  } finally {
    process.chdir(before);
  }

  assert.equal(outputPath(seen.starts[0]?.args ?? ['--output-path=']), resolve(folder, '1.json'));
});

test('a folder that is not there yet is made, and an empty one is used', async () => {
  const empty = newFolder();
  mkdirSync(empty);
  for (const folder of [join(newFolder(), 'inside'), empty]) {
    const { parts } = fakes();
    assert.equal(await run([address, folder], parts), 0);
    assert.equal(readdirSync(folder).length, 5);
  }
});

test('a folder that already holds a file ends with 2, so an old report never counts', async () => {
  const folder = newFolder();
  mkdirSync(folder);
  writeFileSync(join(folder, '1.json'), 'old');

  const seen = await refuses([address, folder], {}, /not empty/);

  assert.deepEqual(seen.starts, []);
  assert.equal(readFileSync(join(folder, '1.json'), 'utf8'), 'old');
});

test('a folder that is a file ends with 2', async () => {
  const file = newFolder();
  writeFileSync(file, '');

  const seen = await refuses([address, file], {}, /report folder \(E[A-Z]+\)/);

  assert.deepEqual(seen.starts, []);
});

for (const [what, code] of [
  ['another code than 0', 1],
  ['a signal', null],
]) {
  test(`a run that ends with ${what} stops the rest and ends with 2`, async () => {
    const seen = await refuses([address, newFolder()], { codes: [0, code] }, /run 2 ended with/);

    assert.equal(seen.starts.length, 2);
  });
}

test('a run that cannot start ends with 2 and shows only the code of the error', async () => {
  const runNode = async () => {
    throw Object.assign(new Error('a long path'), { code: 'ENOENT' });
  };

  const seen = await refuses([address, newFolder()], {}, /run 1 \(ENOENT\)/, { runNode });

  assert.doesNotMatch(seen.said.join('\n'), /a long path/);
});

test('a missing browser ends with 2 and says how to install it', async () => {
  const seen = await refuses([address, newFolder()], {}, /playwright install chromium/, {
    browser: () => join(scratch, 'no-browser'),
  });

  assert.deepEqual(seen.starts, []);
});

test('a missing Lighthouse ends with 2', async () => {
  const seen = await refuses([address, newFolder()], {}, /Lighthouse \(MODULE_NOT_FOUND\)/, {
    commandLine: () => {
      throw Object.assign(new Error('not found'), { code: 'MODULE_NOT_FOUND' });
    },
  });

  assert.deepEqual(seen.starts, []);
});

for (const [what, args] of [
  ['nothing', []],
  ['no folder', [address]],
  ['an empty folder name', [address, '']],
  ['one argument too many', [address, 'reports', 'more']],
]) {
  test(`a call with ${what} ends with 2 and starts nothing`, async () => {
    const seen = await refuses(args, {}, /use: node tools\/run-lighthouse\.mjs/);

    assert.deepEqual(seen.starts, []);
  });
}

test('run by hand, the script ends with 2 on a wrong call', () => {
  const done = spawnSync(process.execPath, [script], { encoding: 'utf8', timeout: 60_000 });

  assert.equal(done.status, 2, done.stderr);
  assert.match(done.stderr, /use: node tools\/run-lighthouse\.mjs/);
});

test('a real program is started with Node, and its exit code comes back', async () => {
  const file = join(scratch, 'ran');
  const program = 'require("node:fs").writeFileSync(process.env.PROOF, "yes"); process.exitCode = 3';

  assert.equal(await runNode(['-e', program], { ...process.env, PROOF: file }), 3);
  assert.equal(existsSync(file), true);
});

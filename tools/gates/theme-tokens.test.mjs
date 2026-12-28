// Runs the stylesheet check on small planted stylesheets in a temporary folder. No build is needed.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import * as gate from './theme-tokens.mjs';

const script = fileURLToPath(new URL('./theme-tokens.mjs', import.meta.url));

// Values of the UI contract as the build writes them: shorter, and with other quotes.
const built = {
  '--color-navy': '#0b1b45',
  '--color-surface': '#fff',
  '--color-border-input': '#7886a6',
  '--color-border-on-navy': '#6f86cc',
  '--color-focus-light': '#2446e0',
  '--color-focus-navy': '#ffc857',
  '--font-text': '"Red Hat Text Variable", "Segoe UI", sans-serif',
  '--text-tab': '.8125rem',
  '--text-brand-phone--letter-spacing': '-.02em',
  '--shadow-sheet': '0 -16px 40px -16px #0b1b4559',
  '--breakpoint-md': '48rem',
  '--breakpoint-xl': '80rem',
};

// The theme block with every token. A change of undefined leaves that token out.
function sheet(changes = {}, rest = '') {
  const all = { ...gate.tokens, ...built, ...changes };
  const theme = Object.entries(all)
    .filter(([, value]) => value !== undefined)
    .map(([name, value]) => `${name}:${value}`)
    .join(';');
  return `/*! a banner | https://example.test */\n@layer theme{:root,:host{--spacing:.25rem;--font-weight-bold:700;${theme}}}${rest}`;
}

async function webFolder(t, files) {
  const folder = await mkdtemp(join(tmpdir(), 'olmcp-tokens-'));
  t.after(() => rm(folder, { recursive: true, force: true }));
  for (const [path, content] of Object.entries(files)) {
    await mkdir(dirname(join(folder, path)), { recursive: true });
    await writeFile(join(folder, path), content);
  }
  return folder;
}

function check(args) {
  const lines = [];
  const say = (line) => lines.push(line);
  const status = gate.run(args, { log: say, report: say });
  return { status, said: lines.join('\n') };
}

async function judged(t, css, others = {}) {
  const folder = await webFolder(t, { 'assets/index-abc.css': css, ...others });
  const result = check([folder]);
  assert.ok(!result.said.includes(folder), 'no path of this computer may show');
  return result;
}

test('a stylesheet with every token and no other passes', async (t) => {
  const result = await judged(t, sheet());

  assert.equal(result.status, 0, result.said);
});

test('the list holds the colors, ranges and fonts of the UI contract', () => {
  const colors = Object.keys(gate.tokens).filter((name) => name.startsWith('--color-'));

  assert.equal(colors.length, 45);
  assert.equal(gate.tokens['--color-navy'], '#0b1b45');
  assert.equal(gate.tokens['--color-border-on-navy'], '#6f86cc');
  assert.equal(gate.tokens['--color-border-input'], '#7886a6');
  assert.equal(gate.tokens['--color-focus-light'], '#2446e0');
  assert.equal(gate.tokens['--color-focus-navy'], '#ffc857');
  assert.equal(gate.tokens['--breakpoint-md'], '48rem');
  assert.equal(gate.tokens['--breakpoint-xl'], '80rem');
  assert.equal(gate.tokens['--font-display'], "'Red Hat Display Variable', sans-serif");
});

for (const name of ['--color-red-500', '--color-slate-100', '--color-white']) {
  test(`a stylesheet with the default color ${name} of Tailwind fails`, async (t) => {
    const result = await judged(t, sheet({ [name]: 'oklch(63.7% .237 25.331)' }));

    assert.equal(result.status, 1, result.said);
    assert.ok(result.said.includes(`${name} is not a token of the UI contract`), result.said);
  });
}

for (const name of ['--radius-lg', '--text-sm', '--breakpoint-sm', '--shadow-md', '--font-sans', '--animate-spin']) {
  test(`a stylesheet with the default ${name} of Tailwind fails`, async (t) => {
    const result = await judged(t, sheet({ [name]: '1rem' }));

    assert.equal(result.status, 1, result.said);
    assert.ok(result.said.includes(`${name} is not a token of the UI contract`), result.said);
  });
}

test('a stylesheet without one of the tokens fails', async (t) => {
  const result = await judged(t, sheet({ '--color-border-on-navy': undefined }));

  assert.equal(result.status, 1, result.said);
  assert.match(result.said, /--color-border-on-navy is missing/);
});

test('a stylesheet with another value for a token fails', async (t) => {
  const result = await judged(t, sheet({ '--color-navy': '#000080' }));

  assert.equal(result.status, 1, result.said);
  assert.match(result.said, /--color-navy is #000080, not #0b1b45/);
});

test('a second rule that changes a token fails', async (t) => {
  const result = await judged(t, sheet({}, '@media (width>=48rem){:root{--color-navy:#000}}'));

  assert.equal(result.status, 1, result.said);
  assert.match(result.said, /--color-navy is #000, not #0b1b45/);
});

test('the skeleton fade may be switched off, and helper values are not tokens', async (t) => {
  const rest = '@media (prefers-reduced-motion:reduce){:root{--animate-skeleton:none}}.x{--tw-shadow:0 0 #0000;--focus-offset:2px}';
  const result = await judged(t, sheet({}, rest));

  assert.equal(result.status, 0, result.said);
});

for (const [what, rule] of [
  ['a font', '@font-face{src:url(https://fonts.example.test/a.woff2)format("woff2")}'],
  ['an address in quotes with no scheme', '.x{background:url("//cdn.example.test/a.png")}'],
  ['an address in single quotes and capitals', ".x{background:URL( 'HTTP://cdn.example.test/a.png' )}"],
  ['an imported stylesheet', '@import "https://cdn.example.test/a.css";'],
  ['an imported address', '@import url(http://cdn.example.test/a.css);'],
]) {
  test(`a stylesheet that names another site for ${what} fails`, async (t) => {
    const result = await judged(t, sheet({}, rule));

    assert.equal(result.status, 1, result.said);
    assert.match(result.said, /assets\/index-abc\.css names another site/);
  });
}

test('addresses of our own are fine', async (t) => {
  const rest = '.x{background:url(/assets/a.png)}.y{background:url("./b.png")}.z{mask:url(#mark)}';
  const result = await judged(t, sheet({}, rest));

  assert.equal(result.status, 0, result.said);
});

test('a stylesheet outside the assets folder that names another site fails too', async (t) => {
  const result = await judged(t, sheet(), { 'lock/page.css': 'a{background:url(https://cdn.example.test/a.png)}' });

  assert.equal(result.status, 1, result.said);
  assert.match(result.said, /lock\/page\.css names another site/);
});

for (const [what, files] of [
  ['no stylesheet', { 'assets/index-abc.js': '' }],
  ['no assets folder', { 'index.html': '' }],
  ['two app stylesheets', { 'assets/index-abc.css': sheet(), 'assets/other-def.css': '' }],
]) {
  test(`a web folder with ${what} ends with 2`, async (t) => {
    const folder = await webFolder(t, files);

    const result = check([folder]);

    assert.equal(result.status, 2, result.said);
    assert.match(result.said, /could not run/);
    assert.ok(!result.said.includes(folder), result.said);
  });
}

test('a missing folder argument ends with 2', () => {
  const result = spawnSync(process.execPath, [script], { encoding: 'utf8', timeout: 60_000 });

  assert.equal(result.status, 2, result.stderr);
});

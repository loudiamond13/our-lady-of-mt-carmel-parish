// A made code is never printed: its form is checked as yes or no.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { codeLength, letters, makeCode, run } from './preview-code.mjs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const server = read('../../OLMCP.Server/Shared/Preview/PreviewPass.cs');

// Five groups of five, four of them for the code of 20 characters.
const form = /^[ABCDEFGHJKMNPQRSTUVWXYZ2-9]{5}(-[ABCDEFGHJKMNPQRSTUVWXYZ2-9]{5}){3}$/;

function fake({ env = {}, screen = true } = {}) {
  const written = [];
  const told = [];
  return {
    env,
    stdout: { isTTY: screen, write: (text) => written.push(text) },
    stderr: { write: (text) => told.push(text) },
    written,
    told,
  };
}

test('the characters are the ones the server allows', () => {
  assert.equal(letters, server.match(/SearchValues\.Create\("([A-Z0-9]+)"\)/)?.[1]);
  assert.equal(letters.length, 31);
});

test('the code is as long as the server wants it', () => {
  assert.equal(codeLength, Number(server.match(/CodeLength = (\d+);/)?.[1]));
  assert.equal(codeLength, 20);
});

test('a code has 20 allowed characters in groups of five with dashes', () => {
  assert.ok(form.test(makeCode()), 'a made code has another form');
});

test('each character is one pick out of all 31', () => {
  const asked = [];
  let next = 0;

  const code = makeCode((count) => {
    asked.push(count);
    return next++;
  });

  assert.deepEqual(asked, Array(20).fill(31));
  assert.equal(code, 'ABCDE-FGHJK-MNPQR-STUVW');
});

test('every allowed character can be picked, and no other', () => {
  const seen = new Set();
  for (let made = 0; made < 2000; made++) for (const character of makeCode().replaceAll('-', '')) seen.add(character);

  assert.ok(seen.size === 31 && [...seen].every((character) => letters.includes(character)), 'the picks are wrong');
});

test('the picks come from the safe random source of Node', (context) => {
  const unsafe = context.mock.method(Math, 'random', () => {
    throw new Error('not safe enough');
  });

  assert.ok(form.test(makeCode()), 'a made code has another form');
  assert.equal(unsafe.mock.callCount(), 0);
  assert.match(read('./preview-code.mjs'), /import \{ randomInt \} from 'node:crypto';/);
});

test('on a screen it writes one code and nothing else', () => {
  const process = fake();

  assert.equal(run(process), 0);

  assert.equal(process.written.length, 1);
  assert.ok(form.test(process.written[0].replace(/\n$/, '')), 'the screen did not get one code');
  assert.equal(process.told.length, 0);
});

for (const [name, given] of [
  ['with CI set', { env: { CI: 'true' } }],
  ['with CI set to false', { env: { CI: 'false' } }],
  ['in GitHub Actions', { env: { GITHUB_ACTIONS: 'true' } }],
  ['when the output does not go to a screen', { screen: false }],
  ['when the output says nothing about a screen', { screen: undefined }],
]) {
  test(`it refuses ${name}`, () => {
    const process = fake(given);
    if ('screen' in given) process.stdout.isTTY = given.screen;
    let made = 0;

    assert.equal(
      run(process, () => {
        made++;
        return 'FAKE';
      }),
      2,
    );

    assert.equal(made, 0);
    assert.equal(process.written.length, 0);
    assert.equal(process.told.length, 1);
    assert.match(process.told[0], /^preview-code: /);
  });
}

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { isKeyFile, keyNames, keyTypes } from './key-files.mjs';

// Written out again here, so a change to the lists has to be made twice.
const types = ['pfx', 'p12', 'pk12', 'pkcs12', 'p8', 'pem', 'key', 'ppk', 'pvk', 'jks', 'keystore'];
const names = ['id_rsa', 'id_dsa', 'id_ecdsa', 'id_ed25519'];

test('the lists hold every type and name of a private key file', () => {
  assert.deepEqual(keyTypes, types);
  assert.deepEqual(keyNames, names);
});

test('a file with a key type or a key name is a key file, in any folder and letter case', () => {
  const files = [...types.map((type) => `example.${type}`), ...names];

  for (const file of files) {
    for (const path of [file, file.toUpperCase(), `keys/${file}`, `one/two/${file}`]) {
      assert.equal(isKeyFile(path), true, path);
    }
  }
  assert.equal(isKeyFile('keys/Example.P12'), true);
  assert.equal(isKeyFile('two words\nexample.pem'), true);
});

test('a name that only holds such a word is not a key file', () => {
  for (const path of [
    'key.ts',
    'keys.json',
    'id_rsa.pub',
    'monkey',
    'keystore',
    'example.pem.md',
    'old_id_rsa',
    'id_rsa/readme.md',
    'example.key/readme.md',
  ]) {
    assert.equal(isKeyFile(path), false, path);
  }
});

test('the ignore list has a line for each type and each name', () => {
  const lines = readFileSync(new URL('../../.gitignore', import.meta.url), 'utf8').split(/\r?\n/);

  for (const line of [...keyTypes.map((type) => `*.${type}`), ...keyNames]) {
    assert.ok(lines.includes(line), `${line} is missing in .gitignore`);
  }
});

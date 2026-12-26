import { expect, test } from 'vitest';

// Proof that the shared check of setup.ts is on (D-108). An expected failure counts as a passed test.
// The shared check does the asserting, so the tests expect none of their own.
console.log('planted while loading');

test.fails('a message written while the file loads fails its first test', () => {
  expect.assertions(0);
});

test.fails('a message written in a test fails that test', () => {
  expect.assertions(0);
  console.log('planted');
});

test('after a failed check the next test starts clean', ({ onTestFinished }) => {
  expect.assertions(0);
  // This runs after the check of this test, so it is between two tests.
  onTestFinished(() => console.log('planted between two tests'));
});

test.fails('a message written between two tests fails the next one', () => {
  expect.assertions(0);
});

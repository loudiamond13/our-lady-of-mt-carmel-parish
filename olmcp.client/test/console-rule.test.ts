import { expect, test } from 'vitest';

import { keepWatching, watchConsole } from './console-rule';

// Each test runs the check itself, so nothing is left for the shared check.
const writesNothing = ['createTask', 'timeStamp'];
const silent = () => writesNothing.map((name): unknown => Reflect.get(console, name));
const functions = () =>
  Object.entries(console).filter(([name, value]) => typeof value === 'function' && !writesNothing.includes(name));

test.each(['log', 'info', 'debug', 'warn', 'error', 'trace', 'table', 'dir'] as const)(
  'console.%s fails the check, which names it and its text',
  (method) => {
    const check = watchConsole();

    console[method]('planted');

    expect(check).toThrow(`console.${method}: planted`);
  },
);

test.each([false, undefined])('console.assert with %s as its first value fails the check', (value) => {
  const check = watchConsole();

  console.assert(value, 'planted');

  expect(check).toThrow('console.assert: planted');
});

test('console.assert that holds writes nothing and passes', () => {
  const check = watchConsole();

  console.assert(true, 'planted');

  expect(check).not.toThrow();
});

test('a call with no message fails the check', () => {
  const check = watchConsole();

  console.log();

  expect(check).toThrow('console.log');
});

test('a test that writes nothing passes', () => {
  expect(watchConsole()).not.toThrow();
});

test('every console function is watched, and the real ones are back after a failed check', () => {
  const before = functions();
  const check = watchConsole();
  const unchanged = functions().filter(([name, value]) => before.some(([n, v]) => n === name && v === value));
  console.log('planted');

  expect(check).toThrow('console.log: planted');
  expect(unchanged).toEqual([]);
  expect(functions()).toEqual(before);
});

test('console.timeStamp and console.createTask write no message, so they are left alone', () => {
  const real = silent();
  const check = watchConsole();

  console.timeStamp('planted');

  expect(silent()).toEqual(real);
  expect(check).not.toThrow();
});

test('the kept watch starts again after each check, also after a failed one', () => {
  const watch = keepWatching();
  console.log('first');

  expect(() => watch.checkAndGoOn()).toThrow('console.log: first');
  console.log('second');
  expect(() => watch.checkAndStop()).toThrow('console.log: second');
});

test('the last check of the kept watch puts the real console functions back', () => {
  const before = functions();
  const watch = keepWatching();

  watch.checkAndGoOn();
  const during = functions();
  watch.checkAndStop();

  expect(during).not.toEqual(before);
  expect(functions()).toEqual(before);
});

test('a console function kept from before a check still reaches the watch that is on', () => {
  const watch = keepWatching();
  const kept = console.warn;
  watch.checkAndGoOn();

  kept('planted');

  expect(() => watch.checkAndStop()).toThrow('console.warn: planted');
});

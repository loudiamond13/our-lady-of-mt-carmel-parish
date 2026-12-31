import { reasonsOf } from './support/reasons';
import { expect, test } from './support/watch';

const error = {
  message: '\u001B[31mExpected: 1\u001B[39m\nReceived: 2',
  location: { file: 'C:/made-up/a.spec.ts', line: 12, column: 3 },
};

test('a failed try says why, in plain text, with its line and no path', () => {
  expect(reasonsOf({ status: 'failed', errors: [error] }, 'passed')).toEqual([
    'Expected: 1\nReceived: 2\n    at line 12',
  ]);
});

test('a try that ran out of time says every reason', () => {
  const errors = [{ message: 'Out of time' }, error];

  expect(reasonsOf({ status: 'timedOut', errors }, 'passed')).toHaveLength(2);
});

test('a passed, a skipped and an expected failure say nothing', () => {
  expect(reasonsOf({ status: 'passed', errors: [] }, 'passed')).toEqual([]);
  expect(reasonsOf({ status: 'skipped', errors: [] }, 'passed')).toEqual([]);
  expect(reasonsOf({ status: 'failed', errors: [error] }, 'failed')).toEqual([]);
});

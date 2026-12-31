import { stderr } from 'node:process';
import { stripVTControlCharacters } from 'node:util';

import type { Reporter, TestCase, TestResult } from '@playwright/test/reporter';

/** Why a try failed, in plain text, with the line of the test. Empty when it passed. */
export function reasonsOf(result: Pick<TestResult, 'status' | 'errors'>, expected: TestCase['expectedStatus']) {
  if (result.status === expected || result.status === 'skipped') return [];
  return result.errors.map(({ message, value, location }) => {
    const words = stripVTControlCharacters(message ?? value ?? 'no reason was given');
    return `${words.split('\n').slice(0, 30).join('\n')}${location ? `\n    at line ${location.line}` : ''}`;
  });
}

// The list names the reasons only when the run ends, and a run that GitHub stops never gets there.
export default class Reasons implements Reporter {
  printsToStdio() {
    return false;
  }

  onTestEnd(test: TestCase, result: TestResult) {
    for (const reason of reasonsOf(result, test.expectedStatus)) stderr.write(`why "${test.title}": ${reason}\n`);
  }
}

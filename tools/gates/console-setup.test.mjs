import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const setup = readFileSync(new URL('../../olmcp.client/test/setup.ts', import.meta.url), 'utf8');

// Client tests cannot see this part: it runs after the last test of a file.
test('D-108: after the last test of a file, the page is cleaned up and the console is checked', () => {
  const [, last = ''] = setup.match(/^afterAll\(async \(\) => \{\r?\n([\s\S]*?)^\}\);/m) ?? [];
  const steps = last.split('\n').map((line) => line.trim());

  assert.ok(steps.includes('await cleanup();'), 'no clean up');
  assert.ok(steps.lastIndexOf('watch.checkAndStop();') > steps.indexOf('await cleanup();'), 'no check after the clean up');
});

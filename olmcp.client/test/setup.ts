import { afterEach, beforeEach } from 'vitest';

import { watchConsole } from './console-rule';

// D-108: any console message fails the test. No message is allowed.
let check: () => void;

beforeEach(() => {
  check = watchConsole();
});

afterEach(() => {
  check();
});

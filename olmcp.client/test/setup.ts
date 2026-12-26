import { afterAll, afterEach, beforeEach } from 'vitest';

import { keepWatching } from './console-rule';

// D-108: any console message fails the tests. No message is allowed.
const watch = keepWatching();

// Loaded under the watch, so what React writes while it loads is seen too.
const { cleanup } = await import('vitest-browser-react');

beforeEach(() => watch.checkAndGoOn());
afterEach(() => watch.checkAndGoOn());
afterAll(async () => {
  // The last component is taken away while the console is still watched.
  await cleanup();
  watch.checkAndStop();
});

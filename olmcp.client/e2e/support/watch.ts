import { test as base, expect, type Request } from '@playwright/test';

import { lockedOrigin } from '../../playwright.config';

export { expect };

declare global {
  interface Window {
    reportBlocked: (blocked: string) => Promise<void>;
  }
}

export interface Watch {
  // The one address whose bad status a test expects. The answer and the browser's console line for it
  // must then come, once each. Only Chromium is sure to write that line.
  expectBadStatus: (address: string, status: number) => void;
  // In place of the one above, for a script file that is answered with 503 `times` times. The browser then
  // also drops the request. The answer, the console line and the dropped request must each come that often.
  expectFailedScript: (address: string, times: number) => void;
  // Waits until no file is loading. A link loads its page early on focus or pointer, and leaving the page
  // before that is done drops the request.
  allLoaded: () => Promise<void>;
}

// Every test made with this one fails at its end after a console message of any level, a page error,
// a failed request, a bad answer, a request to another address or content blocked by the policy.
export const test = base.extend<{ watch: Watch }>({
  watch: [
    async ({ context, baseURL, browserName }, provide) => {
      const problems: string[] = [];
      let expected: { url: string; status: number; times: number; script: boolean } | undefined;
      let answered = 0;
      let logged = 0;
      let dropped = 0;
      const loading = new Set<Request>();
      let changed = Date.now();
      const ended = (request: Request) => {
        loading.delete(request);
        changed = Date.now();
      };
      const expectOne = (address: string, status: number, times: number, script: boolean) => {
        if (expected) throw new Error('A test may expect the bad status of one address only.');
        expected = { url: new URL(address, baseURL).href, status, times, script };
      };

      context.on('console', (message) => {
        const own = `Failed to load resource: the server responded with a status of ${expected?.status} (`;
        const its = message.type() === 'error' && message.location().url === expected?.url;
        if (logged < (expected?.times ?? 0) && its && message.text().startsWith(own)) {
          logged += 1;
          return;
        }
        problems.push(`console ${message.type()}: ${message.text()}`);
      });
      context.on('weberror', (error) => problems.push(`page error: ${error.error().message}`));
      const own = [new URL(baseURL!).origin, lockedOrigin];
      context.on('request', (request) => {
        const { protocol, origin } = new URL(request.url());
        if (protocol.startsWith('http') && !own.includes(origin))
          problems.push(`request to another address: ${origin}`);
        loading.add(request);
        changed = Date.now();
      });
      context.on('requestfinished', ended);
      context.on('requestfailed', (request) => {
        ended(request);
        if (expected?.script && dropped < expected.times && request.url() === expected.url) {
          dropped += 1;
          return;
        }
        problems.push(`failed request: ${request.url()}`);
      });
      context.on('response', (response) => {
        if (response.status() < 400) return;
        const its = response.url() === expected?.url && response.status() === expected.status;
        if (its && answered < (expected?.times ?? 0)) {
          answered += 1;
          return;
        }
        problems.push(`answer ${response.status()}: ${response.url()}`);
      });
      await context.exposeFunction('reportBlocked', (blocked: string) =>
        problems.push(`blocked by the policy: ${blocked}`),
      );
      await context.addInitScript(() => {
        document.addEventListener('securitypolicyviolation', (event) => {
          void window.reportBlocked(`${event.violatedDirective} ${event.blockedURI}`);
        });
      });

      await provide({
        expectBadStatus: (address, status) => expectOne(address, status, 1, false),
        expectFailedScript: (address, times) => expectOne(address, 503, times, true),
        // A file can ask for the next one, so the quiet has to last a moment.
        allLoaded: () => expect.poll(() => loading.size === 0 && Date.now() - changed >= 100).toBe(true),
      });

      if (expected) {
        const { url, status, times, script } = expected;
        if (answered < times) problems.push(`${answered} of ${times} answers ${status} came from ${url}`);
        if (browserName === 'chromium' && logged < times)
          problems.push(`${logged} of ${times} console lines came for ${url}`);
        if (script && dropped < times) problems.push(`${dropped} of ${times} requests were dropped for ${url}`);
      }
      expect(problems).toEqual([]);
    },
    { auto: true },
  ],
});

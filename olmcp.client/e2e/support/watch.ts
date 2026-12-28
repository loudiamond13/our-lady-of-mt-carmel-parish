import { test as base, expect } from '@playwright/test';

export { expect };

declare global {
  interface Window {
    reportBlocked: (blocked: string) => Promise<void>;
  }
}

interface Watch {
  // The one address whose bad status a test expects. The answer and the browser's console line for it
  // must then come, once each.
  expectBadStatus: (address: string, status: number) => void;
}

// Every test made with this one fails at its end after a console message of any level, a page error,
// a failed request, a bad answer or content blocked by the policy.
export const test = base.extend<{ watch: Watch }>({
  watch: [
    async ({ context, baseURL }, provide) => {
      const problems: string[] = [];
      let expected: { url: string; status: number } | undefined;
      let answered = false;
      let logged = false;

      context.on('console', (message) => {
        const own = `Failed to load resource: the server responded with a status of ${expected?.status} (`;
        const its = message.type() === 'error' && message.location().url === expected?.url;
        if (!logged && its && message.text().startsWith(own)) {
          logged = true;
          return;
        }
        problems.push(`console ${message.type()}: ${message.text()}`);
      });
      context.on('weberror', (error) => problems.push(`page error: ${error.error().message}`));
      context.on('requestfailed', (request) => problems.push(`failed request: ${request.url()}`));
      context.on('response', (response) => {
        if (response.status() < 400) return;
        if (!answered && response.url() === expected?.url && response.status() === expected.status) {
          answered = true;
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
        expectBadStatus: (address, status) => {
          if (expected) throw new Error('A test may expect the bad status of one address only.');
          expected = { url: new URL(address, baseURL).href, status };
        },
      });

      if (expected && !answered) problems.push(`no answer ${expected.status} came from ${expected.url}`);
      if (expected && !logged) problems.push(`no console line came for the answer of ${expected.url}`);
      expect(problems).toEqual([]);
    },
    { auto: true },
  ],
});

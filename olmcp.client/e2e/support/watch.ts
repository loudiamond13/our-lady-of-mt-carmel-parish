import { test as base, expect, type BrowserContext, type Page, type Request } from '@playwright/test';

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

// What the helpers tell the watch, and learn from it, about the browser window of a test.
type Notes = { pictures: number; scripts: boolean };
const notes = new WeakMap<BrowserContext, Notes>();
// A window that a test opens for itself has no watch, and runs scripts.
const notesOf = (page: Page) => notes.get(page.context()) ?? { pictures: 0, scripts: true };

export const runsScripts = (page: Page) => notesOf(page).scripts;

/** Told before each picture. In WebKit Playwright puts a style of its own into the page for it, which the policy stops. */
export const expectPicture = (page: Page) => (notesOf(page).pictures += 1);

const pictureProblems = [
  "console error: Refused to apply a stylesheet because its hash, its nonce, or 'unsafe-inline' does not appear in the style-src directive of the Content Security Policy.",
  'blocked by the policy: style-src-elem inline',
];

// Lines that Firefox writes about the test itself: about code that Playwright runs in the page, and about the
// address of this computer.
const firefoxLines = [
  /^\[JavaScript Warning: "Layout was forced before the page was fully loaded\. .*\{file: "debugger eval code"/,
  /^\[JavaScript Warning: "“127\.0\.0\.1” has been classified as a bounce tracker\. /,
];

// React sets the address of a picture twice, and a page can be left before its picture is there. Firefox and
// WebKit then report the request that they stop themselves. Any other failure has other words.
const stopped = /^NS_BINDING_ABORTED$|cancell?ed/i;

// Every test made with this one fails at its end after a console message of any level, a page error,
// a failed request, a bad answer, a request to another address or content blocked by the policy.
export const test = base.extend<{ watch: Watch }>({
  watch: [
    async ({ context, baseURL, browserName, javaScriptEnabled }, provide) => {
      const problems: string[] = [];
      const own = [new URL(baseURL!).origin, lockedOrigin];
      const note: Notes = { pictures: 0, scripts: javaScriptEnabled };
      notes.set(context, note);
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
        const text = message.text();
        if (browserName === 'firefox' && firefoxLines.some((line) => line.test(text))) return;
        const answer = `Failed to load resource: the server responded with a status of ${expected?.status} (`;
        const script = `[JavaScript Warning: "Loading failed for the module with source “${expected?.url}”."`;
        const its =
          browserName === 'firefox' && expected?.script
            ? text.startsWith(script)
            : message.type() === 'error' && message.location().url === expected?.url && text.startsWith(answer);
        if (logged < (expected?.times ?? 0) && its) {
          logged += 1;
          return;
        }
        problems.push(`console ${message.type()}: ${text}`);
      });
      context.on('weberror', (error) => problems.push(`page error: ${error.error().message}`));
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
        const why = request.failure()?.errorText ?? '';
        if (browserName !== 'chromium' && request.resourceType() === 'image' && stopped.test(why)) return;
        problems.push(`failed request: ${request.url()} (${why})`);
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
        // Firefox reports no answer for a script that a test answers itself. The dropped request stands for it.
        if (answered < times && !(script && browserName === 'firefox'))
          problems.push(`${answered} of ${times} answers ${status} came from ${url}`);
        if (browserName === 'chromium' && logged < times)
          problems.push(`${logged} of ${times} console lines came for ${url}`);
        if (script && dropped < times) problems.push(`${dropped} of ${times} requests were dropped for ${url}`);
      }
      for (const problem of browserName === 'webkit' ? pictureProblems : []) {
        for (let left = note.pictures; left > 0 && problems.includes(problem); left--) {
          problems.splice(problems.indexOf(problem), 1);
        }
      }
      expect(problems).toEqual([]);
    },
    { auto: true },
  ],
});

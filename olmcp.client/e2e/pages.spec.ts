import { expect, test } from '@playwright/test';

declare global {
  interface Window {
    reportBlocked: (blocked: string) => Promise<void>;
  }
}

// Console messages of any level, errors, failed requests and blocked content.
let problems: string[];

test.beforeEach(async ({ page }) => {
  problems = [];
  page.on('console', (message) => problems.push(`console ${message.type()}: ${message.text()}`));
  page.on('pageerror', (error) => problems.push(`page error: ${error.message}`));
  page.on('requestfailed', (request) => problems.push(`failed request: ${request.url()}`));
  page.on('response', (response) => {
    if (response.status() >= 400) {
      problems.push(`answer ${response.status()}: ${response.url()}`);
    }
  });
  await page.exposeFunction('reportBlocked', (blocked: string) => problems.push(`blocked by the policy: ${blocked}`));
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (event) => {
      void window.reportBlocked(`${event.violatedDirective} ${event.blockedURI}`);
    });
  });
});

test.afterEach(() => {
  expect(problems).toEqual([]);
});

// A plain request runs no script, so this is what the server sends by itself.
test('the server sends the title and description of the news page', async ({ request }) => {
  const answer = await request.get('/news');
  const html = await answer.text();

  expect(answer.status()).toBe(200);
  expect(html.match(/<title>[^<]*<\/title>/g)).toEqual(['<title>News | Our Lady of Mt. Carmel Parish</title>']);
  expect(html.match(/<meta\s+name="description"[^>]*>/g)).toEqual([
    '<meta name="description" content="News at Our Lady of Mt. Carmel Parish." />',
  ]);
});

test('the news page shows in the public layout', async ({ page }) => {
  await page.goto('/news');

  await expect(page.getByRole('main').getByRole('heading', { level: 1, name: 'News' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  await expect(page.getByRole('main').getByText('This page is not ready yet.')).toBeVisible();
  await expect(page.getByRole('banner').getByRole('link', { name: 'Our Lady of Mt. Carmel Parish' })).toBeVisible();
});

import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

declare global {
  interface Window {
    reportBlocked: (blocked: string) => Promise<void>;
  }
}

const policy =
  "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; " +
  "connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'";

const parishName = (page: Page) => page.getByRole('heading', { level: 1, name: 'Our Lady of Mt. Carmel Parish' });

const pageWidth = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth);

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

test('the page shows under the strict policy and fits the screen', async ({ page }) => {
  const answer = await page.goto('/');

  await expect(parishName(page)).toBeVisible();
  await expect(page).toHaveTitle('Our Lady of Mt. Carmel Parish');
  expect(answer?.headers()['content-security-policy']).toBe(policy);
  expect(await pageWidth(page)).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0);
});

test('axe finds nothing', async ({ page }) => {
  await page.goto('/');
  await expect(parishName(page)).toBeVisible();

  const { violations } = await new AxeBuilder({ page }).analyze();

  expect(violations.map((violation) => violation.id)).toEqual([]);
});

for (const width of [320, 768]) {
  test(`the page fits a screen of ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 640 });
    await page.goto('/');

    await expect(parishName(page)).toBeVisible();
    expect(await pageWidth(page)).toBeLessThanOrEqual(width);
  });
}

test('an unknown page address answers 404 and says so', async ({ page, baseURL }) => {
  const answer = await page.goto('/no-such-page');
  const main = page.getByRole('main');

  expect(answer?.status()).toBe(404);
  await expect(main.getByRole('heading', { level: 1, name: 'We could not find that page.' })).toBeVisible();
  await expect(main.getByText('It may have moved, or the address may be mistyped.')).toBeVisible();
  await expect(main.getByRole('link', { name: 'Go to the home page' })).toHaveAttribute('href', '/');
  await expect(main.getByRole('link', { name: 'Mass Times' })).toHaveAttribute('href', '/mass-times');
  await expect(main.getByRole('link', { name: 'News' })).toHaveAttribute('href', '/news');
  await expect(page.getByRole('banner')).toBeVisible();
  await expect(page).toHaveTitle('Page not found | Our Lady of Mt. Carmel Parish');
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((violation) => violation.id)).toEqual([]);

  // The browser reports the 404 of this one address, once as an answer and once in the console.
  expect([...problems].sort()).toEqual([
    `answer 404: ${baseURL}/no-such-page`,
    'console error: Failed to load resource: the server responded with a status of 404 (Not Found)',
  ]);
  problems = [];
});

test('an unknown API address is not found', async ({ request }) => {
  const answer = await request.get('/api/no-such-address');

  expect(answer.status()).toBe(404);
});

// The test browser does not ask for the tab icon by itself.
test('the tab icon is served', async ({ page, request }) => {
  await page.goto('/');
  const address = await page.locator('link[rel="icon"]').getAttribute('href');

  const answer = await request.get(address ?? '');

  expect(answer.status()).toBe(200);
  expect(answer.headers()['content-type']).toBe('image/svg+xml');
});

// D-145: without these two the search score cannot reach its limit.
test('the page has one description, in the words of the parish', async ({ page }) => {
  await page.goto('/');
  const description = page.locator('meta[name="description"]');

  await expect(description).toHaveCount(1);
  await expect(description).toHaveAttribute(
    'content',
    'Mass times, parish news, the weekly bulletin and contact details of Our Lady of Mt. Carmel Parish.',
  );
});

test('the robots file is plain text and allows everything', async ({ request }) => {
  const answer = await request.get('/robots.txt');

  expect(answer.status()).toBe(200);
  expect(answer.headers()['content-type']).toMatch(/^text\/plain/);
  expect((await answer.text()).split(/\r?\n/).filter(Boolean)).toEqual(['User-agent: *', 'Allow: /']);
});

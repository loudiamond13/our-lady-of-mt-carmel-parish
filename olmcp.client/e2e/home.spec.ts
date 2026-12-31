import { AxeBuilder } from '@axe-core/playwright';
import type { Page } from '@playwright/test';

import { openPage, pages } from './support/pages';
import { screens, sidewaysScroll } from './support/screens';
import { expect, test } from './support/watch';

const policy =
  "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; " +
  "connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'";

const parishName = (page: Page) => page.getByRole('heading', { level: 1, name: 'Our Lady of Mt. Carmel Parish' });

test('the page shows under the strict policy and fits the screen', async ({ page }) => {
  const answer = await page.goto('/');

  await expect(parishName(page)).toBeVisible();
  await expect(page).toHaveTitle('Our Lady of Mt. Carmel Parish');
  expect(answer?.headers()['content-security-policy']).toBe(policy);
  expect(await sidewaysScroll(page)).toEqual([]);
});

test('axe finds nothing', async ({ page }) => {
  await page.goto('/');
  await expect(parishName(page)).toBeVisible();

  const { violations } = await new AxeBuilder({ page }).analyze();

  expect(violations.map((violation) => violation.id)).toEqual([]);
});

for (const { width, height } of screens) {
  test(`every page fits a screen of ${width} by ${height} px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const shown of pages) {
      await openPage(page, shown);

      await expect(page.getByRole('heading', { level: 1, name: shown.heading })).toBeVisible();
      expect(await sidewaysScroll(page), shown.address).toEqual([]);
    }
  });
}

test('a page is measured with its own fonts, also when they come late', async ({ page }) => {
  await page.route('**/*.woff2', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 500));
    await route.continue();
  });
  for (const shown of pages) {
    await openPage(page, shown, { waitUntil: 'commit' });
    await expect(page.getByRole('heading', { level: 1, name: shown.heading })).toBeVisible();

    await sidewaysScroll(page);

    expect(await page.evaluate(() => document.fonts.status), shown.address).toBe('loaded');
  }
});

test('an unknown page address answers 404 and says so', async ({ page, watch }) => {
  watch.expectBadStatus('/no-such-page', 404);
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

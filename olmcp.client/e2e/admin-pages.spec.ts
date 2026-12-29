// Every admin address on the published app: the server's head, the page, and a page that cannot load.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { AxeBuilder } from '@axe-core/playwright';
import type { Page } from '@playwright/test';

import { pageList } from '../src/core/routes/pageList';
// A browser test is not a public file, and it compares this list with what the server sends.
// oxlint-disable-next-line no-restricted-imports
import { adminNotFoundTitle, adminPageList } from '../src/modules/admin/pages/adminPageList';
import { sidewaysScroll } from './support/screens';
import { expect, test } from './support/watch';

const couldNotLoad = 'This page could not load.';
const notFound = 'We could not find that page.';
const notReady = 'This page is not ready yet.';

const heading = (page: Page, name: string) =>
  page.getByRole('main').getByRole('heading', { level: 1, name, exact: true });
const tryAgain = (page: Page) => page.getByRole('button', { name: 'Try again' });
const toDashboard = (page: Page) => page.getByRole('main').getByRole('link', { name: 'Go to the dashboard' });

// On a phone the menu opens from its button.
async function choose(page: Page, name: string) {
  if (page.viewportSize()!.width < 768) {
    await page.getByRole('banner').getByRole('button', { name: 'Menu' }).click();
  }
  await page.getByRole('navigation', { name: 'Admin' }).getByRole('link', { name, exact: true }).click();
}

// Goes to an address as the app does, without a pointer on any link.
const goInApp = (page: Page, address: string) =>
  page.evaluate((to) => {
    history.pushState(null, '', to);
    dispatchEvent(new PopStateEvent('popstate'));
  }, address);

// The first answer for a built file fails, as on a weak connection. The count of all asks is handed back.
async function failOnce(
  page: Page,
  watch: { expectFailedScript: (address: string, times: number) => void },
  name: string,
) {
  const asked = { count: 0 };
  await page.route(`**/assets/${name}-*.js`, async (route) => {
    asked.count += 1;
    if (asked.count > 1) return route.continue();
    watch.expectFailedScript(route.request().url(), 1);
    return route.fulfill({ status: 503, body: '' });
  });
  return asked;
}

async function axeFindings(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  return violations.map((violation) => violation.id);
}

// The server's own list, read from its source: an address that only one side has shows here.
test("the two lists of the app hold the addresses of the server's 20", () => {
  const file = join(import.meta.dirname, '..', '..', 'OLMCP.Server', 'Shared', 'Pages', 'PageList.cs');
  const served = [...readFileSync(file, 'utf8').matchAll(/\b(?:new|Public|Admin)\("(\/[^"]*)"/g)].map(
    (found) => found[1]!,
  );
  const known = [...pageList, ...adminPageList].map(({ address }) => address as string);

  expect(served).toHaveLength(20);
  expect(known.toSorted()).toEqual(served.toSorted());
});

test.describe('what the server sends by itself', () => {
  // No script runs.
  test.use({ javaScriptEnabled: false });

  for (const { address, title } of adminPageList) {
    test(`the server sends the head of ${address}`, async ({ page }) => {
      const answer = await page.goto(address);

      expect(answer?.status()).toBe(200);
      await expect(page).toHaveTitle(title);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
    });
  }
});

test('every admin page opens, fits 320 px also with text at 200%, and axe finds nothing', async ({ page }) => {
  for (const { address, heading: name, title } of adminPageList) {
    await page.goto(address);
    await expect(heading(page, name)).toBeVisible();
    await expect(page.getByRole('main').getByText(notReady)).toBeVisible();
    await expect(page).toHaveTitle(title);
    expect(await axeFindings(page), address).toEqual([]);
    const size = page.viewportSize()!;
    await page.setViewportSize({ width: 320, height: 640 });
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%';
    });
    expect(await sidewaysScroll(page), address).toEqual([]);
    await page.setViewportSize(size);
  }
});

test('/admin/x answers 404 with the admin title, and keeps the admin layout', async ({ page, watch }) => {
  watch.expectBadStatus('/admin/x', 404);

  const answer = await page.goto('/admin/x');

  expect(answer?.status()).toBe(404);
  await expect(heading(page, notFound)).toBeVisible();
  await expect(page).toHaveTitle(adminNotFoundTitle);
  await expect(page.getByRole('banner')).toBeVisible();
  await expect(page.getByRole('contentinfo')).toHaveCount(0);
  await expect(page.locator('[aria-current="page"]')).toHaveCount(0);
  expect(await axeFindings(page)).toEqual([]);
  await page.setViewportSize({ width: 320, height: 640 });
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '200%';
  });
  expect(await sidewaysScroll(page)).toEqual([]);

  await toDashboard(page).click();

  await expect(heading(page, 'Dashboard')).toBeFocused();
  await expect(page).toHaveTitle('Dashboard | OLMC Admin');
});

test('the server answers 404 for an unknown admin address before any script runs', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false, ignoreHTTPSErrors: true });
  const page = await context.newPage();

  const answer = await page.goto('/admin/x');

  expect(answer?.status()).toBe(404);
  await expect(page).toHaveTitle(adminNotFoundTitle);
  await context.close();
});

test('an admin page whose file is blocked shows the load error, and another menu item still opens', async ({
  page,
  watch,
}) => {
  const asked = await failOnce(page, watch, 'AdminNotReadyPage');
  await page.goto('/admin');
  await expect(heading(page, 'Dashboard')).toBeVisible();

  await goInApp(page, '/admin/mass-schedule');

  await expect(heading(page, couldNotLoad)).toBeFocused();
  await expect(page.getByRole('main').getByText('Check your connection and try again.')).toBeVisible();
  await expect(tryAgain(page)).toBeVisible();
  // The name of the page that failed, not of the one before.
  await expect(page).toHaveTitle('Mass Schedule | OLMC Admin');
  expect(await axeFindings(page)).toEqual([]);
  expect(await sidewaysScroll(page)).toEqual([]);

  await choose(page, 'Dashboard');

  await expect(heading(page, 'Dashboard')).toBeFocused();
  await expect(page).toHaveTitle('Dashboard | OLMC Admin');
  expect(asked.count).toBe(1);
});

test('"Try again" loads an admin page, without loading the site again', async ({ page, watch }) => {
  const asked = await failOnce(page, watch, 'AdminNotReadyPage');
  await page.goto('/admin/mass-schedule');
  await expect(heading(page, couldNotLoad)).toBeFocused();
  await expect(page).toHaveTitle('Mass Schedule | OLMC Admin');
  // Kept by the window, so it is gone once the server sends the page again.
  await page.evaluate(() => Object.assign(window, { sameVisit: true }));

  await tryAgain(page).click();

  await expect(heading(page, 'Mass Schedule')).toBeFocused();
  expect(await page.evaluate(() => 'sameVisit' in window)).toBe(true);
  expect(asked.count).toBe(2);
});

test('without its layout file the message stands alone, and "Try again" works', async ({ page, watch }) => {
  await failOnce(page, watch, 'AdminLayout');
  await page.goto('/admin');

  await expect(heading(page, couldNotLoad)).toBeFocused();
  await expect(page.getByRole('banner')).toHaveCount(0);
  await expect(page).toHaveTitle('Dashboard | OLMC Admin');
  expect(await sidewaysScroll(page)).toEqual([]);

  await tryAgain(page).click();

  await expect(heading(page, 'Dashboard')).toBeVisible();
  await expect(page.getByRole('banner')).toBeVisible();
  expect(await sidewaysScroll(page)).toEqual([]);
});

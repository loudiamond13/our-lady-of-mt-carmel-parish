import type { Page } from '@playwright/test';

import { sidewaysScroll } from './support/screens';
import { expect, test } from './support/watch';

const parish = 'Our Lady of Mt. Carmel Parish';
const couldNotLoad = 'This page could not load.';

type Watch = { expectFailedScript: (address: string, times: number) => void };

// The first answers for a page's file fail, as on a weak connection. The count of all asks is handed back.
async function failPageFile(page: Page, watch: Watch, name: string, times: number) {
  const asked = { count: 0 };
  // Counted here: with no connection Firefox does not come to the answer below.
  page.on('request', (request) => {
    if (!request.url().includes(`/assets/${name}-`)) return;
    asked.count += 1;
    if (asked.count === 1) watch.expectFailedScript(request.url(), times);
  });
  await page.route(`**/assets/${name}-*.js`, async (route) => {
    if (asked.count > times) return route.continue();
    return route.fulfill({ status: 503, body: '' });
  });
  return asked;
}

const heading = (page: Page, name: string) => page.getByRole('main').getByRole('heading', { level: 1, name });
// A phone shows the name without "Parish". This match holds for both forms.
const homeLink = (page: Page) => page.getByRole('banner').getByRole('link', { name: 'Our Lady of Mt. Carmel' });
const tryAgain = (page: Page) => page.getByRole('button', { name: 'Try again' });

// Goes to an address as the app does, without a pointer on any link.
const goInApp = (page: Page, address: string) =>
  page.evaluate((to) => {
    history.pushState(null, '', to);
    dispatchEvent(new PopStateEvent('popstate'));
  }, address);

// Kept by the window, so it is gone once the server sends the page again.
const mark = (page: Page) => page.evaluate(() => Object.assign(window, { sameVisit: true }));
const marked = (page: Page) => page.evaluate(() => 'sameVisit' in window);

test('a page file that fails shows the message, and the header still works', async ({ page, watch }) => {
  const asked = await failPageFile(page, watch, 'NotReadyPage', 1);
  await page.goto('/');
  await expect(heading(page, parish)).toBeVisible();

  await goInApp(page, '/news');

  await expect(heading(page, couldNotLoad)).toBeFocused();
  await expect(page.getByRole('main').getByText('Check your connection and try again.')).toBeVisible();
  await expect(tryAgain(page)).toBeVisible();
  await expect(page).toHaveTitle(`News | ${parish}`);
  expect(await sidewaysScroll(page)).toEqual([]);
  await homeLink(page).click();
  await expect(heading(page, parish)).toBeFocused();
  expect(asked.count).toBe(1);
});

test('"Try again" loads the page, without loading the site again', async ({ page, watch }) => {
  const asked = await failPageFile(page, watch, 'NotReadyPage', 1);
  await page.goto('/');
  await expect(heading(page, parish)).toBeVisible();
  await mark(page);
  await goInApp(page, '/news');
  await expect(heading(page, couldNotLoad)).toBeVisible();

  await tryAgain(page).click();

  await expect(heading(page, 'News')).toBeFocused();
  await expect(page).toHaveTitle(`News | ${parish}`);
  expect(await marked(page)).toBe(true);
  expect(asked.count).toBe(2);
});

test('a second failure in a row opens the same address fresh from the server', async ({ page, watch }) => {
  const asked = await failPageFile(page, watch, 'NotReadyPage', 2);
  await page.goto('/news');
  await expect(heading(page, couldNotLoad)).toBeFocused();
  await expect(page).toHaveTitle(`News | ${parish}`);
  // Leaving the page too early would cut off its font.
  expect(await sidewaysScroll(page)).toEqual([]);
  await mark(page);

  await tryAgain(page).click();

  await expect(heading(page, 'News')).toBeVisible();
  expect(await marked(page)).toBe(false);
  expect(new URL(page.url()).pathname).toBe('/news');
  expect(asked.count).toBe(3);
  expect(await sidewaysScroll(page)).toEqual([]);
});

// D-366: the browser's own page would have no header and no button.
test('with no connection "Try again" shows the message again, and works once it is back', async ({
  page,
  context,
  watch,
}) => {
  const asked = await failPageFile(page, watch, 'NotReadyPage', 2);
  await page.goto('/');
  await expect(heading(page, parish)).toBeVisible();
  await mark(page);
  await context.setOffline(true);
  await goInApp(page, '/news');
  await expect(heading(page, couldNotLoad)).toBeFocused();
  await tryAgain(page).focus();

  await page.keyboard.press('Enter');

  await expect.poll(() => asked.count).toBe(2);
  await expect(heading(page, couldNotLoad)).toBeFocused();
  await expect(homeLink(page)).toBeVisible();
  expect(await marked(page)).toBe(true);

  await context.setOffline(false);
  await tryAgain(page).click();
  await expect(heading(page, 'News')).toBeFocused();
});

test('pointing at a link loads its page, and the click asks for it no more', async ({ page }) => {
  let asked = 0;
  page.on('request', (request) => {
    if (/\/assets\/HomePage-[^/]*\.js$/.test(request.url())) asked += 1;
  });
  await page.goto('/news');
  await expect(heading(page, 'News')).toBeVisible();
  expect(asked).toBe(0);

  await homeLink(page).hover();
  await expect.poll(() => asked).toBe(1);
  await expect(heading(page, 'News')).toBeVisible();
  await homeLink(page).click();

  await expect(heading(page, parish)).toBeFocused();
  expect(asked).toBe(1);
});

test('a failed early load shows nothing, and the click after it works', async ({ page, watch, browserName }) => {
  const asked = await failPageFile(page, watch, 'HomePage', 1);
  await page.goto('/news');
  await expect(heading(page, 'News')).toBeVisible();

  const failed = page.waitForEvent('requestfailed');
  await homeLink(page).hover();
  await failed;
  await expect(heading(page, 'News')).toBeVisible();
  await expect(tryAgain(page)).toHaveCount(0);
  await homeLink(page).click();

  await expect(heading(page, parish)).toBeFocused();
  // After a failure WebKit does not share one request between the focus on the link and the click.
  expect(browserName === 'webkit' ? [2, 3] : [2]).toContain(asked.count);
});

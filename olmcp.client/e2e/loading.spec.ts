// Slow and broken connections, and reduced motion, on the published app. A page file that fails, the menu beside
// it and a second failure are in loadError.spec.ts.
import type { Page } from '@playwright/test';

import { notReadyText } from '../src/core/routes/pageList';
import { adminPageList } from './support/adminPages';
import { openPage, pages } from './support/pages';
import { fontsThere, sidewaysScroll } from './support/screens';
import { expect, test } from './support/watch';

declare global {
  interface Window {
    shiftSum?: number;
    shapesSeen?: boolean;
  }
  interface PerformanceEntry {
    // The score of a layout shift.
    readonly value?: number;
  }
}

const parish = 'Our Lady of Mt. Carmel Parish';
const couldNotLoad = 'This page could not load.';
const startSentence = 'This page could not load. Check your connection and try again.';

const heading = (page: Page, name: string) =>
  page.getByRole('main').getByRole('heading', { level: 1, name, exact: true });
// Hidden from screen readers, so found by their mark.
const shapes = (page: Page) => page.locator('main .animate-skeleton').filter({ visible: true });
const loadingLine = (page: Page) => page.getByText('Loading.', { exact: true });
const newsLink = (page: Page) =>
  page.getByRole('link', { name: 'News', exact: true }).filter({ visible: true }).first();

// Goes to an address as the app does, without a pointer on any link.
const goInApp = (page: Page, address: string) =>
  page.evaluate((to) => {
    history.pushState(null, '', to);
    dispatchEvent(new PopStateEvent('popstate'));
  }, address);

// Something for a route to wait on, until the test lets it go.
function gate() {
  let release!: () => void;
  const held = new Promise<void>((done) => {
    release = done;
  });
  return { held, release };
}

// A built file that does not come until the test lets it, as on a very slow connection.
// Firefox and WebKit call a page loaded only when the held file is there, so the tests do not wait for that.
async function holdFile(page: Page, name: string) {
  const { held, release } = gate();
  await page.route(`**/assets/${name}-*.js`, async (route) => {
    await held;
    await route.continue();
  });
  return release;
}

// Chromium scores layout shifts. Firefox and WebKit do not, and there only the places of the parts are compared.
const countShifts = () => {
  window.shiftSum = 0;
  if (!PerformanceObserver.supportedEntryTypes.includes('layout-shift')) return;
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) window.shiftSum = (window.shiftSum ?? 0) + (entry.value ?? 0);
  }).observe({ type: 'layout-shift' });
};

const shiftSum = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<number | undefined>((done) => {
        // D-385: a fixed wait. The browser reports a shift a moment after the frame that had it, and tells nothing
        // when there was none.
        setTimeout(() => done(window.shiftSum), 100);
      }),
  );

// Where the heading and the part around the page stand, with the fonts in place.
async function places(page: Page, around: 'footer' | 'header') {
  await fontsThere(page);
  return {
    heading: await page.locator('main h1').filter({ visible: true }).boundingBox(),
    around: await page.locator(around).boundingBox(),
  };
}

// Firefox can place the same part a fifteenth of a pixel away, as its lengths go in steps of a sixtieth.
async function expectSamePlaces(page: Page, around: 'footer' | 'header', before: Awaited<ReturnType<typeof places>>) {
  const now = await places(page, around);
  for (const part of ['heading', 'around'] as const) {
    for (const side of ['x', 'y', 'width', 'height'] as const) {
      const moved = Math.abs(now[part]![side] - before[part]![side]);
      expect(moved, `${part}, ${side}: from ${before[part]![side]} to ${now[part]![side]}`).toBeLessThanOrEqual(0.1);
    }
  }
}

for (const { address, file, name } of [
  { address: '/', file: 'HomePage', name: parish },
  { address: '/news', file: 'NotReadyPage', name: 'News' },
]) {
  test(`a slow first load of ${address} shows shapes where the page then stands`, async ({ page }) => {
    await page.addInitScript(countShifts);
    const release = await holdFile(page, file);

    await page.goto(address, { waitUntil: 'domcontentloaded' });

    await expect(shapes(page).first()).toBeVisible();
    await expect(page.getByRole('main')).toHaveAttribute('aria-busy', 'true');
    await expect(loadingLine(page)).toHaveCount(1);
    await expect(page.getByRole('banner')).toBeVisible();
    const before = await places(page, 'footer');
    release();

    await expect(heading(page, name)).toBeVisible();
    await expect(shapes(page)).toHaveCount(0);
    await expect(page.getByRole('main')).not.toHaveAttribute('aria-busy');
    await expectSamePlaces(page, 'footer', before);
    expect(await shiftSum(page)).toBeLessThanOrEqual(0.1);
  });
}

test('a slow page from a link shows shapes where the page then stands', async ({ page }) => {
  await page.goto('/');
  await expect(heading(page, parish)).toBeVisible();
  const release = await holdFile(page, 'NotReadyPage');

  await newsLink(page).click();

  await expect(shapes(page).first()).toBeVisible();
  await expect(loadingLine(page)).toHaveCount(1);
  const before = await places(page, 'footer');
  await page.evaluate(countShifts);
  release();

  await expect(heading(page, 'News')).toBeFocused();
  await expect(page.getByRole('main').getByText(notReadyText)).toBeVisible();
  await expectSamePlaces(page, 'footer', before);
  expect(await shiftSum(page)).toBeLessThanOrEqual(0.1);
});

test('a slow admin address shows the shapes of the menu, then of the page, in their places', async ({
  page,
  hasTouch,
}) => {
  await page.addInitScript(countShifts);
  const release = await holdFile(page, 'AdminLayout');

  await page.goto('/admin/mass-schedule', { waitUntil: 'domcontentloaded' });

  await expect(page.locator('header .animate-skeleton').first()).toBeVisible();
  await expect(loadingLine(page)).toHaveCount(1);
  const menu = await page.locator('header').boundingBox();
  // On a phone the loading header has 20 px more navy at its bottom (D-398). The heading area takes its place.
  if (hasTouch && menu) menu.height -= 20;
  release();

  await expect(heading(page, 'Mass Schedule')).toBeVisible();
  await expect(page.locator('.animate-skeleton')).toHaveCount(0);
  expect(await page.locator('header').boundingBox()).toEqual(menu);
  expect(await shiftSum(page)).toBeLessThanOrEqual(0.1);

  // Inside the portal the menu stays, and only the page area changes.
  const releasePage = await holdFile(page, 'DashboardPage');
  await goInApp(page, '/admin');
  await expect(shapes(page).first()).toBeVisible();
  const before = await places(page, 'header');
  await page.evaluate(countShifts);
  releasePage();

  await expect(heading(page, 'Dashboard')).toBeFocused();
  await expectSamePlaces(page, 'header', before);
  expect(await shiftSum(page)).toBeLessThanOrEqual(0.1);
});

test('a pointer on a link loads its page, so the click shows it without shapes', async ({ page }) => {
  await page.goto('/');
  await expect(heading(page, parish)).toBeVisible();
  // A second of delay: without the early load the click would show shapes.
  await page.route('**/assets/NotReadyPage-*.js', async (route) => {
    await new Promise((done) => setTimeout(done, 1000));
    await route.continue();
  });
  const loaded = page.waitForEvent('requestfinished', (request) => request.url().includes('/assets/NotReadyPage-'));

  await newsLink(page).hover();
  await loaded;
  await page.evaluate(() => {
    new MutationObserver(() => {
      if (document.querySelector('main .animate-skeleton')) window.shapesSeen = true;
    }).observe(document.body, { childList: true, subtree: true });
  });
  await newsLink(page).click();

  await expect(heading(page, 'News')).toBeFocused();
  expect(await page.evaluate(() => window.shapesSeen)).toBeUndefined();
});

test('with data saver on, a pointer on a link loads nothing before the click', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, 'connection', { get: () => ({ saveData: true }) });
  });
  await page.goto('/');
  await expect(heading(page, parish)).toBeVisible();
  const release = await holdFile(page, 'NotReadyPage');
  const asked: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/assets/NotReadyPage-')) asked.push(request.url());
  });

  await newsLink(page).hover();
  await newsLink(page).focus();
  // A later request that is done. A load started by the pointer would have been asked for before it.
  await page.evaluate(async () => {
    const picture = new Image();
    picture.src = '/favicon.svg?later';
    await picture.decode();
  });
  expect(asked).toEqual([]);
  await newsLink(page).click();

  await expect(shapes(page).first()).toBeVisible();
  release();
  await expect(heading(page, 'News')).toBeFocused();
  expect(asked).toHaveLength(1);
});

test('after "Try again" the shapes show until the page is there', async ({ page, watch }) => {
  let asked = 0;
  const { held, release } = gate();
  await page.route('**/assets/NotReadyPage-*.js', async (route) => {
    asked += 1;
    if (asked === 1) {
      watch.expectFailedScript(route.request().url(), 1);
      return route.fulfill({ status: 503, body: '' });
    }
    await held;
    return route.continue();
  });
  await page.goto('/');
  await expect(heading(page, parish)).toBeVisible();
  await goInApp(page, '/news');
  await expect(heading(page, couldNotLoad)).toBeFocused();

  await page.getByRole('button', { name: 'Try again' }).click();

  await expect(shapes(page).first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Try again' })).toBeHidden();
  await expect(page.getByRole('main')).toHaveAttribute('aria-busy', 'true');
  release();
  await expect(heading(page, 'News')).toBeFocused();
});

test('a page file that never answers shows the message after 15 seconds', async ({ page, watch }) => {
  await page.clock.install();
  const release = await holdFile(page, 'NotReadyPage');
  await page.goto('/news', { waitUntil: 'domcontentloaded' });
  await expect(shapes(page).first()).toBeVisible();
  await expect(heading(page, couldNotLoad)).toBeHidden();

  await page.clock.fastForward(15_000);

  await expect(heading(page, couldNotLoad)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
  release();
  await watch.allLoaded();
});

test("with the app's own script blocked, the start message shows after 15 seconds", async ({ page, watch }, info) => {
  await page.route('**/assets/index-*.js', async (route) => {
    watch.expectFailedScript(route.request().url(), 1);
    await route.fulfill({ status: 503, body: '' });
  });
  const message = page.locator('.start-message');
  const from = Date.now();

  await page.goto('/');

  await expect(message).toBeHidden();
  // The message is pure style, so no clock can be faked for it. One project waits for real. The others move
  // the browser's own animation to its end.
  if (info.project.name === 'desktop') {
    await expect(message).toBeVisible({ timeout: 25_000 });
    expect(Date.now() - from).toBeGreaterThanOrEqual(15_000);
  } else {
    await message.evaluate((element) => {
      for (const animation of element.getAnimations()) animation.finish();
    });
    await expect(message).toBeVisible();
  }
  await expect(heading(page, parish)).toBeVisible();
  await expect(page.getByRole('main').getByText(startSentence)).toBeVisible();
  expect(await sidewaysScroll(page)).toEqual([]);
});

test.describe('with scripts off', () => {
  test.use({ javaScriptEnabled: false });

  test('the start message shows at once', async ({ page }) => {
    await page.goto('/');

    // Much less than the 15 seconds.
    await expect(heading(page, parish)).toBeVisible({ timeout: 5_000 });
    await expect(page.getByRole('main').getByText(startSentence)).toBeVisible();
  });
});

// Running animations, and elements that would fade or slide on a change.
const movement = (page: Page) =>
  page.evaluate(() => ({
    animations: document.getAnimations().length,
    transitions: [...document.querySelectorAll('*')].filter((element) =>
      getComputedStyle(element)
        .transitionDuration.split(', ')
        .some((time) => time !== '0s'),
    ).length,
  }));

test('the shapes of a slow page fade, and stand still with reduced motion', async ({ page }) => {
  const release = await holdFile(page, 'NotReadyPage');
  await page.goto('/news', { waitUntil: 'domcontentloaded' });
  await expect(shapes(page).first()).toBeVisible();
  // So the check below can fail.
  expect((await movement(page)).animations).toBeGreaterThan(0);

  await page.emulateMedia({ reducedMotion: 'reduce' });

  expect(await movement(page)).toEqual({ animations: 0, transitions: 0 });
  release();
  await expect(heading(page, 'News')).toBeVisible();
});

test('with reduced motion nothing on any page moves', async ({ page, watch }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const admin = adminPageList.map(({ address, heading: name }) => ({ address, heading: name }));

  for (const shown of [...pages, ...admin]) {
    await openPage(page, shown);
    await expect(heading(page, shown.heading)).toBeVisible();
    expect(await movement(page), shown.address).toEqual({ animations: 0, transitions: 0 });
    // Leaving a page too early cuts off its font.
    await fontsThere(page);
    await watch.allLoaded();
  }
});

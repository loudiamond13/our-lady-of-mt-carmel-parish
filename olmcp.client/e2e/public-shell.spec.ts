// The public header and footer on the published app, at a phone, a tablet and a desktop size.
import { AxeBuilder } from '@axe-core/playwright';
import type { Locator, Page } from '@playwright/test';

import { frameBlue, noFrame, paintedFrame, places, skipToMain, wholeFrame } from './support/mainFrame';
import { arrived } from './support/pages';
import { screens, sidewaysScroll } from './support/screens';
import { expect, test } from './support/watch';

const parish = 'Our Lady of Mt. Carmel Parish';

type Link = [name: string, address: string, heading: string];

const inner: Link[] = [
  ['Mass Times', '/mass-times', 'Mass Times'],
  ['News', '/news', 'News'],
  ['Bulletin Board', '/bulletin-board', 'Bulletin Board'],
  ['Sacraments', '/sacraments', 'Sacraments'],
  ['About', '/about', 'About'],
  ['Contact', '/contact', 'Contact'],
];
const give: Link = ['Give Online', '/give', 'Give'];
const footer: Link[] = [
  ['Mass Intentions', '/mass-intentions', 'Mass Intentions'],
  ['Privacy', '/privacy', 'Privacy'],
  ['Staff sign in', '/staff-sign-in', 'Staff sign in'],
];

// What each size shows in the header: beside the menu button, and in the menu.
const forms = [
  {
    size: { width: 390, height: 844 },
    home: 'Our Lady of Mt. Carmel',
    menu: 'Menu',
    row: [] as Link[],
    inMenu: [...inner.slice(3), give],
  },
  { size: { width: 834, height: 1194 }, home: parish, menu: 'Main', row: [inner[0]!, give], inMenu: inner },
  { size: { width: 1440, height: 900 }, home: parish, menu: null, row: [...inner, give], inMenu: [] as Link[] },
];

const menuButton = (page: Page) => page.getByRole('banner').getByRole('button', { name: 'Menu' });
const heading = (page: Page, name: string) =>
  page.getByRole('main').getByRole('heading', { level: 1, name, exact: true });

async function follow(page: Page, link: Locator, [, address, title]: Link) {
  await link.click();

  await expect(heading(page, title)).toBeFocused();
  expect(new URL(page.url()).pathname).toBe(address);
  await expect(page).toHaveTitle(title === parish ? parish : `${title} | ${parish}`);
}

for (const { size, home, menu, row, inMenu } of forms) {
  test(`at ${size.width} px every link of the header and the footer opens its page`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto('/');
    await expect(heading(page, parish)).toBeVisible();
    const header = page.getByRole('banner');
    const identity = header.getByRole('link', { name: home, exact: true });

    for (const link of row) {
      await follow(page, header.getByRole('link', { name: link[0], exact: true }).first(), link);
    }
    for (const link of inMenu) {
      await menuButton(page).click();
      const item = header.getByRole('navigation', { name: menu ?? '' }).getByRole('link', { name: link[0] });
      await follow(page, item, link);
      await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'false');
    }
    for (const link of footer) {
      await follow(page, page.getByRole('list', { name: 'Footer' }).getByRole('link', { name: link[0] }), link);
    }
    await follow(page, identity, [home, '/', parish]);
    await expect(menuButton(page)).toHaveCount(menu ? 1 : 0);
  });

  test(`at ${size.width} px header and footer stay while pages change, and axe finds nothing`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto('/news');
    await expect(heading(page, 'News')).toBeVisible();
    await page.getByRole('banner').evaluate((element) => Object.assign(element, { sameElement: true }));
    await page.getByRole('contentinfo').evaluate((element) => Object.assign(element, { sameElement: true }));

    await follow(page, page.getByRole('link', { name: 'Privacy' }), footer[1]!);

    expect(await page.getByRole('banner').evaluate((element) => 'sameElement' in element)).toBe(true);
    expect(await page.getByRole('contentinfo').evaluate((element) => 'sameElement' in element)).toBe(true);
    if (menu) await menuButton(page).click();
    await expect(page.getByRole('navigation', { name: menu ?? 'Main' })).toBeVisible();
    // While the menu slides, the page still shows through where its words are.
    await arrived(page);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((violation) => violation.id)).toEqual([]);
  });
}

test('the skip link is the first Tab stop and moves focus to the main area', async ({ page }) => {
  await page.goto('/news');
  await expect(heading(page, 'News')).toBeVisible();

  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to main content' })).toBeFocused();
  await page.keyboard.press('Enter');

  await expect(page.getByRole('main')).toBeFocused();
  expect(new URL(page.url()).pathname).toBe('/news');
});

test('on a short page the footer sits at the bottom of the screen', async ({ page }) => {
  for (const { size } of forms) {
    await page.setViewportSize(size);
    await page.goto('/news');
    await expect(heading(page, 'News')).toBeVisible();
    expect(await sidewaysScroll(page)).toEqual([]);

    const bottom = await page.getByRole('contentinfo').evaluate((element) => element.getBoundingClientRect().bottom);

    expect(bottom, `${size.width} px`).toBe(size.height);
  }
});

const leftEdge = (locator: Locator) => locator.evaluate((element) => element.getBoundingClientRect().left);
const band = (locator: Locator) =>
  locator.evaluate((element) => {
    const { left, width } = element.getBoundingClientRect();
    return { left, width, fill: getComputedStyle(element).backgroundColor };
  });

// D-269, D-283.
test('at 1920 px header, content and footer keep the 1240 px column, with navy to both edges', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('/news');
  await expect(heading(page, 'News')).toBeVisible();
  expect(await sidewaysScroll(page)).toEqual([]);
  const navy = { left: 0, width: 1920, fill: 'rgb(11, 27, 69)' };

  // 340 px at each side of the column, and 24 px inside it.
  expect(await leftEdge(page.getByRole('banner').getByRole('link', { name: parish }))).toBe(364);
  expect(await leftEdge(heading(page, 'News'))).toBe(364);
  expect(await leftEdge(page.getByRole('contentinfo').locator('p'))).toBe(364);
  expect(await band(page.getByRole('banner'))).toEqual(navy);
  expect(await band(page.getByRole('contentinfo'))).toEqual(navy);
});

test('an open menu causes no sideways scroll on any size, also with text at 200%', async ({ page }) => {
  await page.goto('/news');
  await expect(heading(page, 'News')).toBeVisible();

  for (const text of ['100%', '200%']) {
    await page.evaluate((size) => {
      document.documentElement.style.fontSize = size;
    }, text);
    for (const size of screens) {
      await page.setViewportSize(size);
      const button = menuButton(page);
      if (size.width < 1280) {
        await button.click();
        await expect(button).toHaveAttribute('aria-expanded', 'true');
      }

      expect(await sidewaysScroll(page), `${size.width} by ${size.height} at ${text}`).toEqual([]);

      if (size.width < 1280) await button.click();
    }
  }
});

// D-326. Only a phone and a tablet have a menu button.
for (const { size, home } of forms.slice(0, 2)) {
  test(`at ${size.width} px Back and Forward close the open menu, and the page gets the focus`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto('/');
    await expect(heading(page, parish)).toBeVisible();
    const identity = page.getByRole('banner').getByRole('link', { name: home, exact: true });
    await follow(page, page.getByRole('link', { name: 'Privacy' }), footer[1]!);
    const button = menuButton(page);

    for (const [go, title] of [
      [() => page.goBack(), parish],
      [() => page.goForward(), 'Privacy'],
    ] as const) {
      await button.click();
      await expect(button).toHaveAttribute('aria-expanded', 'true');

      await go();

      await expect(button).toHaveAttribute('aria-expanded', 'false');
      await expect(heading(page, title)).toBeFocused();
    }

    // Only the query or the part after # changes: the same page.
    await button.click();
    for (const address of ['?page=2', '#part']) {
      await page.evaluate((next) => {
        history.pushState(null, '', next);
        dispatchEvent(new PopStateEvent('popstate'));
      }, address);
      await expect(button).toHaveAttribute('aria-expanded', 'true');
    }
    await expect(identity).toBeVisible();
  });
}

// D-271: no header is fixed, and an open menu never runs off the screen.
test('on a very low screen the open menu fits it and scrolls inside itself', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 240 });
  await page.goto('/news');
  await expect(heading(page, 'News')).toBeVisible();
  expect(await sidewaysScroll(page)).toEqual([]);

  await menuButton(page).click();

  const menu = page.getByRole('navigation', { name: 'Menu' });
  const facts = await menu.evaluate((element) => ({
    bottom: element.getBoundingClientRect().bottom,
    hidden: element.scrollHeight - element.clientHeight,
    header: getComputedStyle(element.closest('header')!).position,
  }));
  expect(facts.bottom).toBeLessThanOrEqual(240);
  expect(facts.hidden).toBeGreaterThan(0);
  expect(facts.header).toBe('static');
  await menu.getByRole('link', { name: 'Give Online' }).click();
  await expect(heading(page, 'Give')).toBeFocused();
});

// D-327, D-334: the home page starts navy, the News page is light.
for (const { size } of forms) {
  test(`at ${size.width} px "Skip to main content" draws one blue line inside the page area (D-334)`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    for (const [address, title] of [
      ['/', parish],
      ['/news', 'News'],
    ] as const) {
      await page.goto(address);
      await expect(heading(page, title)).toBeVisible();
      expect(await sidewaysScroll(page), address).toEqual([]);
      const before = await places(page);

      await skipToMain(page);

      expect(await paintedFrame(page), address).toEqual(wholeFrame);
      expect(await places(page), address).toEqual(before);
      expect(await sidewaysScroll(page), address).toEqual([]);
    }
  });
}

test('the frame shows for the keyboard only, takes no click and goes when the focus moves on (D-334)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(heading(page, parish)).toBeVisible();
  await sidewaysScroll(page);
  const main = page.getByRole('main');

  // A press with the mouse also gives the page area the focus.
  await main.click({ position: { x: 40, y: 40 } });
  await expect(main).toBeFocused();
  expect(await paintedFrame(page)).toEqual(noFrame);

  await page.reload();
  await expect(heading(page, parish)).toBeVisible();
  await skipToMain(page);

  // A press on the line reaches what lies under it.
  const under = await main.evaluate((element) => {
    const hit = document.elementFromPoint(1, element.getBoundingClientRect().top + 100);
    return hit !== element && element.contains(hit);
  });
  expect(under).toBe(true);

  // A bar that is fixed over the page area later lies above the line.
  await main.evaluate((element) => {
    const bar = document.body.appendChild(document.createElement('div'));
    bar.id = 'later-bar';
    const top = element.getBoundingClientRect().bottom - 20;
    Object.assign(bar.style, { position: 'fixed', inset: `${top}px 0 auto`, height: '40px', zIndex: '1' });
    bar.style.background = 'white';
  });
  expect(await paintedFrame(page)).toMatchObject({ top: [3], bottom: [0] });
  await page.locator('#later-bar').evaluate((bar) => bar.remove());

  // The next control has its own ring, gold on navy as before, and the line is gone.
  await page.keyboard.press('Tab');
  const next = main.getByRole('link', { name: 'See Mass Times' });
  await expect(next).toBeFocused();
  await expect(next).toHaveCSS('outline-width', '3px');
  await expect(next).toHaveCSS('outline-style', 'solid');
  await expect(next).toHaveCSS('outline-color', 'rgb(255, 200, 87)');
  await expect(next).toHaveCSS('outline-offset', '3px');
  expect(await paintedFrame(page)).toEqual(noFrame);
});

test('the frame also shows in forced colors (D-334)', async ({ page, browserName }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto('/');
  await expect(heading(page, parish)).toBeVisible();
  await sidewaysScroll(page);

  await skipToMain(page);

  // The browser puts its own text color in place of the blue. Safari has no forced colors and keeps the blue.
  const color = await page
    .getByRole('main')
    .evaluate((element) => getComputedStyle(element, '::after').borderTopColor.match(/\d+/g)!.slice(0, 3).join());
  expect(color === frameBlue).toBe(browserName === 'webkit');
  expect(await paintedFrame(page, color)).toEqual(wholeFrame);
});

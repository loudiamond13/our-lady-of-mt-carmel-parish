// The bottom menu and the More sheet of a phone on the published app: the pages are reached by links, and the
// menu never covers anything.
import { AxeBuilder } from '@axe-core/playwright';
import type { Locator, Page } from '@playwright/test';

import { frameBlue, skipToMain } from './support/mainFrame';
import { openPage, pages } from './support/pages';
import { pictureOf } from './support/picture';
import { screens, sidewaysScroll } from './support/screens';
import { expect, test } from './support/watch';

const parish = 'Our Lady of Mt. Carmel Parish';
const phone = { width: 390, height: 844 };
const small = { width: 320, height: 640 };
const low = { width: 640, height: 320 };

const sections = (page: Page) => page.getByRole('navigation', { name: 'Sections' });
const more = (page: Page) => sections(page).getByRole('button', { name: 'More' });
const sheet = (page: Page) => page.getByRole('navigation', { name: 'More' });
const footer = (page: Page) => page.getByRole('list', { name: 'Footer' });
const heading = (page: Page, name: string) =>
  page.getByRole('main').getByRole('heading', { level: 1, name, exact: true });
const box = (locator: Locator) =>
  locator.evaluate((element) => {
    const { left, right, top, bottom } = element.getBoundingClientRect();
    return { left, right, top, bottom };
  });
const toEnd = (page: Page) => page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
const enlarge = (page: Page, size: string) =>
  page.evaluate((value) => {
    document.documentElement.style.fontSize = value;
  }, size);

async function home(page: Page) {
  await page.goto('/');
  await expect(heading(page, parish)).toBeVisible();
  await sidewaysScroll(page);
}

test('on a phone the public pages are reached by pressing links, starting at home', async ({ page }) => {
  await page.setViewportSize(phone);
  await home(page);
  const reached = new Set(['/']);
  const follow = async (link: Locator, address: string, title: string) => {
    await link.click();

    await expect(heading(page, title)).toBeFocused();
    expect(new URL(page.url()).pathname).toBe(address);
    await expect.poll(() => page.title()).toBe(title === parish ? parish : `${title} | ${parish}`);
    reached.add(address);
  };
  const item = (name: string) => sections(page).getByRole('link', { name, exact: true });

  await follow(item('Mass'), '/mass-times', 'Mass Times');
  await follow(item('News'), '/news', 'News');
  await follow(item('Bulletin'), '/bulletin-board', 'Bulletin Board');
  for (const [name, address, title] of [
    ['Sacraments', '/sacraments', 'Sacraments'],
    ['About', '/about', 'About'],
    ['Contact', '/contact', 'Contact'],
    ['Give Online', '/give', 'Give'],
  ] as const) {
    await more(page).click();
    await follow(sheet(page).getByRole('link', { name }), address, title);
    await expect(more(page)).toHaveAttribute('aria-expanded', 'false');
  }
  for (const [name, address] of [
    ['Mass Intentions', '/mass-intentions'],
    ['Privacy', '/privacy'],
    ['Staff sign in', '/staff-sign-in'],
  ] as const) {
    await follow(footer(page).getByRole('link', { name }), address, name);
  }
  await follow(item('Home'), '/', parish);

  // D-290 keeps "Plan a Visit" off the phone home page. "Sign out" is a link of the admin portal.
  // No link goes to the page for an unknown address.
  const without = ['/plan-a-visit', '/sign-out', '/no-such-page'];
  const linked = pages.map((shown) => shown.address).filter((address) => !without.includes(address));
  expect([...reached].toSorted()).toEqual(linked.toSorted());
});

// Walks the whole page with Tab. Lists each control that reaches under the menu, with the 5 px of its ring.
async function walk(page: Page) {
  const seen: string[] = [];
  const covered: string[] = [];
  for (let stop = 0; stop < 60 && seen.at(-1) !== 'More'; stop++) {
    await page.keyboard.press('Tab');
    const found = await page.evaluate(() => {
      const element = document.activeElement!;
      const menu = document.querySelector('nav[aria-label="Sections"]');
      const name = element.getAttribute('aria-label') ?? element.textContent.trim();
      if (!menu) return { name, under: 0, place: '' };
      const own = menu.contains(element);
      const { top, bottom } = element.getBoundingClientRect();
      const under = own ? 0 : bottom + 5 - menu.getBoundingClientRect().top;
      const root = document.documentElement;
      const room = getComputedStyle(root).scrollPaddingBottom;
      const at = `${Math.round(scrollY)} of ${root.scrollHeight - root.clientHeight}`;
      return { name, under, place: `from ${Math.round(top)} to ${Math.round(bottom)}, scrolled ${at}, room ${room}` };
    });
    seen.push(found.name);
    if (found.under > 0.5) covered.push(`${found.name}: ${Math.round(found.under)} px, ${found.place}`);
  }
  return { seen, covered };
}

for (const [size, text] of [
  [small, '100%'],
  [small, '200%'],
  [phone, '100%'],
  [low, '100%'],
] as const) {
  test(`at ${size.width} by ${size.height} px with text at ${text}, no focused control is under the menu`, async ({
    page,
    watch,
  }) => {
    await page.setViewportSize(size);

    for (const shown of pages) {
      await openPage(page, shown);
      await expect(heading(page, shown.heading)).toBeVisible();
      await enlarge(page, text);
      await sidewaysScroll(page);

      // Firefox does not scroll to a control that shows in part above the free space (D-394). So the space holds
      // the menu, a whole link and its ring.
      const space = await page.evaluate(() => {
        const links = [...document.querySelectorAll('footer a')].map((link) => link.getBoundingClientRect().height);
        const menu = document.querySelector('nav[aria-label="Sections"]')!.getBoundingClientRect().height;
        const needed = menu + Math.max(...links) + 5;
        return { needed, free: parseFloat(getComputedStyle(document.documentElement).scrollPaddingBottom) };
      });
      expect(space.free, shown.address).toBeGreaterThanOrEqual(space.needed);

      const { seen, covered } = await walk(page);

      expect(covered, shown.address).toEqual([]);
      // The walk went through the whole page: the footer, then the menu.
      expect(seen.slice(-8), shown.address).toEqual([
        'Mass Intentions',
        'Privacy',
        'Staff sign in',
        'Home',
        'Mass',
        'News',
        'Bulletin',
        'More',
      ]);
      await watch.allLoaded();
    }
  });
}

for (const [size, text] of [
  [small, '100%'],
  [small, '200%'],
  [phone, '100%'],
  [low, '100%'],
] as const) {
  test(`at ${size.width} by ${size.height} px with text at ${text}, the end of a page stands above the menu`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    for (const [address, title] of [
      ['/', parish],
      ['/news', 'News'],
    ] as const) {
      await page.goto(address);
      await expect(heading(page, title)).toBeVisible();
      await enlarge(page, text);
      expect(await sidewaysScroll(page), address).toEqual([]);

      await toEnd(page);

      const menu = await box(sections(page));
      const last = footer(page).getByRole('link', { name: 'Staff sign in' });
      expect((await box(last)).bottom, address).toBeLessThanOrEqual(menu.top);
      expect(menu.bottom, address).toBe(size.height);
      // Nothing lies over the link.
      const hit = await last.evaluate((element) => {
        const { left, right, top, bottom } = element.getBoundingClientRect();
        return [
          [left + 1, top + 1],
          [right - 1, bottom - 1],
        ].every(([x, y]) => element.contains(document.elementFromPoint(x!, y!)));
      });
      expect(hit, address).toBe(true);
    }
  });
}

test('with the sheet open nothing scrolls sideways on a phone, also at 200% text, and axe finds nothing', async ({
  page,
}) => {
  await home(page);

  for (const text of ['100%', '200%']) {
    await enlarge(page, text);
    for (const size of [...screens.filter((screen) => screen.width < 768), low]) {
      await page.setViewportSize(size);
      await more(page).click();
      await expect(sheet(page)).toBeVisible();
      const at = `${size.width} by ${size.height} at ${text}`;

      expect(await sidewaysScroll(page), at).toEqual([]);
      const open = await box(sheet(page));
      expect(open.top, at).toBeGreaterThanOrEqual(0);
      expect(open.bottom, at).toBeCloseTo((await box(sections(page))).top, 0);
      await more(page).click();
    }
  }
  await enlarge(page, '100%');
  await page.setViewportSize(phone);
  await more(page).click();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((violation) => violation.id)).toEqual([]);
});

test('Tab goes from "More" into the sheet, which leaves the page where it is', async ({ page }) => {
  await page.setViewportSize(low);
  await home(page);
  await more(page).focus();
  await page.keyboard.press('Enter');

  for (const name of ['Sacraments', 'About', 'Contact', 'Give Online']) {
    await page.keyboard.press('Tab');
    await expect(sheet(page).getByRole('link', { name })).toBeFocused();
  }
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await page.keyboard.press('Escape');
  await expect(more(page)).toBeFocused();
  await expect(more(page)).toHaveAttribute('aria-expanded', 'false');
});

// D-271: behind the fixed menu counts as off the screen.
test('on a very low screen the open header menu ends above the bottom menu', async ({ page }) => {
  await page.setViewportSize(low);
  await home(page);

  await page.getByRole('banner').getByRole('button', { name: 'Menu' }).click();

  const menu = page.getByRole('banner').getByRole('navigation', { name: 'Menu' });
  expect((await box(menu)).bottom).toBeLessThanOrEqual((await box(sections(page))).top);
  await menu.getByRole('link', { name: 'Give Online' }).click();
  await expect(heading(page, 'Give')).toBeFocused();
});

// The color of one point of the screen, as painted.
async function painted(page: Page, x: number, y: number) {
  const picture = await pictureOf(page, { x, y, width: 1, height: 1 });
  return page.evaluate(async (data) => {
    const bytes = Uint8Array.from(atob(data), (byte) => byte.charCodeAt(0));
    const context = new OffscreenCanvas(1, 1).getContext('2d')!;
    context.drawImage(await createImageBitmap(new Blob([bytes], { type: 'image/png' })), 0, 0);
    return context.getImageData(0, 0, 1, 1).data.slice(0, 3).join();
  }, picture.toString('base64'));
}

test('the blue frame stays under the menu, and its bottom side can be scrolled into view (D-334)', async ({ page }) => {
  // Low enough that the page area reaches under the menu.
  const size = { width: 390, height: 500 };
  await page.setViewportSize(size);
  await home(page);
  await skipToMain(page);
  const main = page.getByRole('main');
  const top = (await box(sections(page))).top;
  const start = await box(main);
  expect(start.bottom).toBeGreaterThan(size.height);

  // The line runs on under the menu, which stays white.
  expect(await painted(page, 1, Math.round(top) - 4)).toBe(frameBlue);
  expect(await painted(page, 1, Math.round(top) + 4)).toBe('255,255,255');

  // The bottom side, brought above the menu.
  await page.evaluate((by) => window.scrollBy(0, by), start.bottom - top + 20);
  const end = (await box(main)).bottom;
  expect(end).toBeLessThan(top);
  expect(await painted(page, 100, Math.round(end) - 2)).toBe(frameBlue);
});

test('the menu, the sheet and the page stay clear of a notch and of the home bar', async ({ page, browserName }) => {
  const notch = { left: 47, right: 47, bottom: 34 };
  await home(page);
  const tag = await page.locator('meta[name="viewport"]').getAttribute('content');
  expect(tag).toContain('viewport-fit=cover');
  // Only Chromium can be given safe areas. The others are checked for the tag alone.
  if (browserName !== 'chromium') return;
  const client = await page.context().newCDPSession(page);
  await client.send('Emulation.setSafeAreaInsetsOverride', { insets: notch });
  // A phone turned sideways, below 768 px.
  let width = 740;
  await page.setViewportSize({ width, height: 360 });
  const clear = async (locator: Locator, name: string) => {
    const all = await locator.all();
    expect(all.length, name).toBeGreaterThan(0);
    for (const element of all) {
      const { left, right } = await box(element);
      expect(left, name).toBeGreaterThanOrEqual(notch.left);
      expect(right, name).toBeLessThanOrEqual(width - notch.right);
    }
  };

  expect(await sidewaysScroll(page)).toEqual([]);
  const menu = await box(sections(page));
  expect([menu.left, menu.right, menu.bottom]).toEqual([0, width, 360]);
  const items = sections(page).locator('a, button');
  await clear(items, 'menu items');
  for (const item of await items.all()) expect((await box(item)).bottom).toBeLessThanOrEqual(360 - notch.bottom);

  await more(page).click();
  await expect(sheet(page)).toBeVisible();
  await clear(sheet(page).getByRole('link'), 'sheet links');
  await more(page).click();

  await clear(page.getByRole('banner').getByRole('link'), 'header links');
  await clear(heading(page, parish), 'heading');
  await toEnd(page);
  await clear(footer(page).getByRole('link'), 'footer links');
  for (const link of await footer(page).getByRole('link').all()) {
    expect((await box(link)).bottom).toBeLessThanOrEqual(menu.top);
  }

  await page.goto('/news');
  await expect(heading(page, 'News')).toBeVisible();
  await page.keyboard.press('Tab');
  await clear(page.getByRole('link', { name: 'Skip to main content' }), 'skip link');

  // Most phones turned sideways are 768 px wide or more. There the tablet layouts show.
  await page.setViewportSize({ width: 844, height: 390 });
  width = 844;
  await expect(sections(page)).toHaveCount(0);
  expect(await sidewaysScroll(page)).toEqual([]);
  await clear(page.getByRole('banner').locator('a:visible, button:visible'), 'tablet header');
  await clear(heading(page, 'News'), 'heading');
  await clear(page.getByRole('contentinfo').getByRole('link'), 'footer links');
  await page.goto('/admin');
  await expect(heading(page, 'Dashboard')).toBeVisible();
  await clear(page.getByRole('navigation', { name: 'Admin' }).getByRole('link'), 'admin strip');
});

test('beside a notch the colors run to the edge of the screen (D-377)', async ({ page, browserName }) => {
  // Only Chromium can be given safe areas. In the others the same colors must reach the edge without them.
  if (browserName === 'chromium') {
    const client = await page.context().newCDPSession(page);
    await client.send('Emulation.setSafeAreaInsetsOverride', { insets: { left: 47, right: 47, bottom: 21 } });
  }
  const navy = '11,27,69';
  // The color in the strip at each side, at the middle of a part.
  const strips = async (part: Locator, width: number) => {
    await part.scrollIntoViewIfNeeded();
    const { top, bottom } = await box(part);
    const y = Math.round((Math.max(top, 0) + Math.min(bottom, 390)) / 2);
    return [await painted(page, 3, y), await painted(page, width - 4, y)];
  };

  for (const width of [740, 844]) {
    await page.setViewportSize({ width, height: 390 });
    await home(page);
    expect(await strips(page.getByRole('banner'), width), `header at ${width}`).toEqual([navy, navy]);
    expect(await strips(heading(page, parish), width), `welcome area at ${width}`).toEqual([navy, navy]);
    const hills = await box(page.locator('main svg:visible').last());
    expect([hills.left, hills.right], `hills at ${width}`).toEqual([0, width]);
    expect(await sidewaysScroll(page)).toEqual([]);
    await toEnd(page);
    expect(await strips(footer(page).getByRole('link').first(), width), `footer at ${width}`).toEqual([navy, navy]);

    await page.goto('/admin');
    await expect(heading(page, 'Dashboard')).toBeVisible();
    const sides = await strips(heading(page, 'Dashboard'), width);
    // The navy of the phone header, or the white menu at the left and the page color at the right.
    expect(sides[0], `admin, left at ${width}`).toBe(width === 740 ? navy : '255,255,255');
    expect(sides[1], `admin, right at ${width}`).toBe(width === 740 ? navy : await painted(page, width - 60, 380));
    expect(await sidewaysScroll(page)).toEqual([]);
  }
});

test('with the phone turned sideways the tablet layout shows', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await home(page);

  await expect(sections(page)).toHaveCount(0);
  await expect(page.getByRole('banner').getByRole('link', { name: 'Mass Times' })).toBeVisible();
  await expect(page.getByRole('banner').getByRole('button', { name: 'Menu' })).toBeVisible();
  await expect(page.getByRole('contentinfo')).toHaveCSS('padding-bottom', '0px');
});

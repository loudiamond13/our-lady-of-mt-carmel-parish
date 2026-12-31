// The welcome area of the home page on the published app: it fits every screen, and nothing jumps while it loads.
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

import type { Locator, Page, Route } from '@playwright/test';

import { pictureOfPart } from './support/picture';
import { fontsThere, screens, sidewaysScroll } from './support/screens';
import { expect, test } from './support/watch';

const parish = 'Our Lady of Mt. Carmel Parish';
const placeholderNavy = '43,69,152';

// The address of the drawing, as the build named it.
function drawing(): string {
  const assets = join(import.meta.dirname, '../../OLMCP.Server/wwwroot/assets');
  const name = readdirSync(assets).find((file) => /^arch-.*\.svg$/.test(file));
  if (!name) throw new Error('the build holds no drawing of the arch');
  return `/assets/${name}`;
}

const heading = (page: Page) => page.getByRole('heading', { level: 1, name: parish });
const frame = (page: Page) => page.getByRole('main').locator('div.bg-placeholder-navy');

// The words that the ridgeline or the arch reaches. Its shapes are taken by the box around them, which is more
// than they paint.
function covered(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const main = document.querySelector('main')!;
    const under = [
      ...[...main.querySelectorAll('polygon')].filter((shape) => shape.checkVisibility()),
      main.querySelector('.bg-placeholder-navy')!,
    ].map((element) => element.getBoundingClientRect());
    // The ridgeline's shapes and the arch. With fewer, the check would pass without looking.
    if (under.length < 8) return ['the ridgeline was not found'];
    return [...main.querySelectorAll('h1, p, a')].flatMap((element) => {
      const words = element.getBoundingClientRect();
      const reached = under.some(
        (box) =>
          box.left < words.right && words.left < box.right && box.top < words.bottom - 0.5 && words.top < box.bottom,
      );
      const cut = element.scrollWidth > element.clientWidth + 1 && element.clientWidth > 0;
      return reached || cut ? [`${element.tagName} "${element.textContent}" ${reached ? 'is covered' : 'is cut'}`] : [];
    });
  });
}

for (const size of screens) {
  test(`at ${size.width} by ${size.height} px nothing scrolls sideways and no words are covered, also at 200% text`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    await page.goto('/');
    await expect(heading(page)).toBeVisible();

    for (const text of ['100%', '200%']) {
      await page.evaluate((value) => {
        document.documentElement.style.fontSize = value;
      }, text);

      expect(await sidewaysScroll(page), text).toEqual([]);
      expect(await covered(page), text).toEqual([]);
    }
  });
}

// The share of the arch that no hill paints, at points 2 px apart. The hills are jagged, so their box says little.
function archShown(page: Page): Promise<number> {
  return page.evaluate(() => {
    const arch = document.querySelector<HTMLElement>('main .bg-placeholder-navy')!;
    const { left, right, top, bottom, width } = arch.getBoundingClientRect();
    const radius = Math.min(parseFloat(getComputedStyle(arch).borderTopLeftRadius), width / 2);
    const hills = [...document.querySelectorAll<SVGPolygonElement>('main polygon')]
      .filter((shape) => shape.checkVisibility())
      .map((shape) => ({ shape, toShape: shape.getScreenCTM()!.inverse() }));
    let all = 0;
    let shown = 0;
    for (let y = top + 1; y < bottom; y += 2) {
      for (let x = left + 1; x < right; x += 2) {
        const corner = Math.min(Math.max(x, left + radius), right - radius);
        if (y < top + radius && Math.hypot(x - corner, y - top - radius) > radius) continue;
        all++;
        if (!hills.some(({ shape, toShape }) => shape.isPointInFill(new DOMPoint(x, y).matrixTransform(toShape))))
          shown++;
      }
    }
    return shown / all;
  });
}

// D-330: the hills and the room kept for them stay as high as at normal text size.
for (const [width, height, hills, room] of [
  [320, 640, 170, 0],
  [834, 1194, 200, 196],
  [1440, 900, 250, 236],
] as const) {
  test(`at ${width} px with text at 200% the hills keep their height and most of the arch shows`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await expect(heading(page)).toBeVisible();

    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%';
    });
    await sidewaysScroll(page);

    const facts = await page.evaluate(() => {
      const band = document.querySelector('main div[aria-hidden]:has(> svg)')!.getBoundingClientRect();
      const text = document.querySelector('main h1')!.parentElement!;
      return {
        hills: band.height,
        room: parseFloat(getComputedStyle(text).paddingBottom),
      };
    });
    expect(facts).toEqual({ hills, room });
    expect(await archShown(page)).toBeGreaterThan(0.5);
  });
}

// D-269, D-283.
test('at 1920 px the navy and the ridgeline reach both edges, and the words keep their column', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('/');
  await expect(heading(page)).toBeVisible();
  await sidewaysScroll(page);
  const across = (selector: string) =>
    page.locator(selector).evaluate((element) => {
      const { left, width } = element.getBoundingClientRect();
      return [left, width];
    });

  expect(await across('main > div')).toEqual([0, 1920]);
  expect(await across('main > div > div[aria-hidden]:has(> svg)')).toEqual([0, 1920]);
  // 340 px at each side of the column, and 24 px inside it.
  expect((await across('main h1'))[0]).toBe(364);
});

test('the two buttons open their pages', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const [name, address, title] of [
    ['See Mass Times', '/mass-times', 'Mass Times'],
    ['Plan a Visit', '/plan-a-visit', 'Plan a Visit'],
  ] as const) {
    await page.goto('/');
    await page.getByRole('main').getByRole('link', { name }).click();

    await expect(page.getByRole('heading', { level: 1, name: title })).toBeFocused();
    expect(new URL(page.url()).pathname).toBe(address);
  }
});

declare global {
  interface Window {
    shifted: number;
  }
}

const settled = (page: Page) =>
  page.evaluate(() => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
const shifted = (page: Page) => page.evaluate(() => window.shifted);

const topOf = async (part: Locator) => (await part.boundingBox())!.y;

// Where the parts of the page start.
async function tops(page: Page) {
  return {
    heading: await topOf(heading(page)),
    text: await topOf(page.locator('main p:visible').last()),
    picture: await topOf(page.locator('main img')),
    footer: await topOf(page.getByRole('contentinfo')),
  } as Record<string, number>;
}

const late = (milliseconds: number) => new Promise((done) => setTimeout(done, milliseconds));

// LOAD-02: the browser's own report of the layout that moved, all of it added up.
for (const size of [
  { width: 320, height: 640 },
  { width: 390, height: 844 },
  { width: 834, height: 1194 },
  { width: 1280, height: 800 },
  { width: 1440, height: 900 },
]) {
  test(`at ${size.width} px a slow picture and slow fonts move the layout by 0.1 or less`, async ({ page }) => {
    // Only Chromium has this report. In every browser the places are compared before and after the picture.
    await page.addInitScript(() => {
      window.shifted = 0;
      if (!PerformanceObserver.supportedEntryTypes.includes('layout-shift')) return;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          const pressed = 'hadRecentInput' in entry && entry.hadRecentInput === true;
          if ('value' in entry && typeof entry.value === 'number' && !pressed) window.shifted += entry.value;
        }
      }).observe({ type: 'layout-shift', buffered: true });
    });
    await page.route('**/*.woff2', async (route) => {
      await late(1000);
      await route.continue();
    });
    let sendPicture: (() => void) | undefined;
    const held = new Promise<void>((done) => (sendPicture = done));
    await page.route(`**${drawing()}`, async (route) => {
      await held;
      await route.continue();
    });
    await page.setViewportSize(size);

    // Not until the page has loaded: that would wait for the picture.
    await page.goto('/', { waitUntil: 'commit' });
    await expect(heading(page)).toBeVisible();
    // The letters of the font before it have other widths on each computer, so the places are taken after it.
    await fontsThere(page);
    expect(await page.locator('main img').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(0);
    const before = await tops(page);
    sendPicture?.();
    await expect.poll(() => page.locator('main img').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(460);
    await settled(page);
    const after = await tops(page);
    for (const [name, top] of Object.entries(before)) {
      expect(Math.abs(after[name]! - top), `${name}: from ${top} to ${after[name]}`).toBeLessThanOrEqual(1);
    }
    const sum = await shifted(page);

    test.info().annotations.push({ type: 'layout shift', description: `${size.width} px: ${sum}` });
    expect(sum).toBeLessThanOrEqual(0.1);

    // Both looks do see a jump: one is made on purpose.
    await page.evaluate(() => {
      const push = document.createElement('div');
      push.style.height = '100px';
      document.body.prepend(push);
    });
    expect((await tops(page)).heading! - after.heading!).toBeGreaterThan(50);
    if (!(await page.evaluate(() => PerformanceObserver.supportedEntryTypes.includes('layout-shift')))) return;
    await expect.poll(() => shifted(page)).toBeGreaterThan(sum);
  });
}

// The pixels of the arch above the ridgeline that are not the color of its frame. The smooth pixels of the curve
// are left out. The arch can start between two rows of pixels, so that edge is a few pixels wide.
async function otherPixels(page: Page) {
  const picture = await pictureOfPart(frame(page));
  const above = await page.evaluate(() => {
    const top = document.querySelector('main .bg-placeholder-navy')!.getBoundingClientRect().top;
    const hills = document.querySelector('main div[aria-hidden]:has(> svg)')!.getBoundingClientRect().top;
    return Math.floor(hills - top);
  });
  return page.evaluate(
    async ({ data, rows, color }) => {
      const bytes = Uint8Array.from(atob(data), (byte) => byte.charCodeAt(0));
      const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
      const context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d')!;
      context.drawImage(bitmap, 0, 0);
      const pixels = context.getImageData(0, 0, bitmap.width, bitmap.height).data;
      const radius = bitmap.width / 2;
      let other = 0;
      for (let y = 0; y < Math.min(rows, bitmap.height); y++) {
        for (let x = 0; x < bitmap.width; x++) {
          if (y < radius + 2 && Math.hypot(x + 0.5 - radius, Math.min(y + 0.5 - radius, 0)) > radius - 3) continue;
          const at = (y * bitmap.width + x) * 4;
          if (pixels.slice(at, at + 3).join() !== color) other++;
        }
      }
      return { rows: Math.min(rows, bitmap.height), other };
    },
    { data: picture.toString('base64'), rows: above, color: placeholderNavy },
  );
}

const archSize = (page: Page) =>
  frame(page).evaluate((element) => {
    const { width, height } = element.getBoundingClientRect();
    return [width, height];
  });

// D-298.
for (const [width, height, size] of [
  [390, 844, [280, 350]],
  [834, 1194, [300, 470]],
  [1280, 800, [460, 600]],
] as const) {
  test(`at ${width} px the arch keeps its size and color while the picture loads, and after it failed`, async ({
    page,
    watch,
    browserName,
  }) => {
    const address = drawing();
    watch.expectBadStatus(address, 404);
    const held: Route[] = [];
    await page.route(`**${address}`, (route) => {
      held.push(route);
    });
    await page.setViewportSize({ width, height });
    // The page is not "loaded" while the picture is on its way.
    await page.goto('/', { waitUntil: 'commit' });
    await expect(heading(page)).toBeVisible();
    await sidewaysScroll(page);

    expect(await archSize(page)).toEqual(size);
    expect(await otherPixels(page)).toMatchObject({ other: 0 });

    // React sets the address of the picture twice, and Firefox then drops the first request for a second one.
    await expect.poll(() => held.length).toBeGreaterThan(0);
    expect(held.length).toBeLessThanOrEqual(browserName === 'firefox' ? 2 : 1);
    await held.at(-1)!.fulfill({ status: 404, body: '' });
    await expect(page.locator('main img')).toHaveCount(0);

    expect(await archSize(page)).toEqual(size);
    const after = await otherPixels(page);
    expect(after.other).toBe(0);
    // Most of the arch stands above the ridgeline.
    expect(after.rows).toBeGreaterThan(size[1] / 2);
  });
}

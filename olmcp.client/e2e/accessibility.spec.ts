// axe on everything that can be seen, at a phone, a tablet and a desktop, with every rule of WCAG 2.0, 2.1 and
// 2.2 at levels A and AA, and the good practice rules of axe. No rule is switched off and no part of a page is
// left out. What axe cannot judge is measured here, from the painted screen.
import { AxeBuilder } from '@axe-core/playwright';
import type { Page, TestInfo } from '@playwright/test';

import { paintedColors, ratio, rgb, wordContrast } from './support/contrast';
import { atEach, everything, fits } from './support/pages';
import { drawn, screensHere } from './support/screens';
import { expect, test } from './support/watch';

declare global {
  interface Window {
    letClicks?: () => void;
  }
}

const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

const sizes = [
  { width: 390, height: 844 },
  { width: 834, height: 1194 },
  { width: 1440, height: 900 },
];

// A phone project goes through the phone size, and the tablet layout as it shows on a phone held sideways.
const sizesHere = (info: TestInfo) =>
  info.project.use.hasTouch ? screensHere(info, [...sizes, { width: 844, height: 390 }]) : sizes;

// A link or button needs 4.5 to 1 for its words and 3 to 1 for an icon that stands alone.
const forWords = 4.5;
const forIcons = 3;
// Large words need 3 to 1: from 24 px, or from 18.66 px when bold.
const needed = (size: number, weight: number) => (size >= 24 || (size >= 18.66 && weight >= 700) ? 3 : 4.5);

async function axe(page: Page) {
  const { violations, incomplete, passes, inapplicable } = await new AxeBuilder({ page }).withTags(tags).analyze();
  return {
    violations: violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.target.join(' ')).join(', ')}`),
    // What axe could not decide.
    incomplete: incomplete.flatMap(({ id, nodes }) => nodes.map((node) => ({ id, part: node.target.join(' ') }))),
    ran: [...violations, ...incomplete, ...passes, ...inapplicable].map((rule) => rule.id),
  };
}

// Each line of words in a part whose contrast is below what its size needs.
async function paleWords(page: Page, within: string): Promise<string[]> {
  const limit = await page
    .locator(within)
    .first()
    .evaluate((element) => {
      const { fontSize, fontWeight } = getComputedStyle(element);
      return { size: Number.parseFloat(fontSize), weight: Number(fontWeight) };
    });
  const measures = await wordContrast(page, within);
  return measures
    .filter((measure) => measure.ratio < needed(limit.size, limit.weight))
    .map((measure) => `"${measure.words}" ${measure.ratio} to 1`);
}

// The frame of a page: its language, one main area, one top heading, and menus that can be told apart.
const frame = (page: Page) =>
  page.evaluate(() => {
    const parts = [...document.querySelectorAll('main, h1, nav')].filter(
      (element) =>
        element.checkVisibility({ visibilityProperty: true }) && !element.closest('[aria-hidden="true"], [hidden]'),
    );
    const names = parts.filter((part) => part.matches('nav')).map((menu) => menu.getAttribute('aria-label') ?? '');
    return {
      lang: document.documentElement.lang,
      mains: parts.filter((part) => part.matches('main')).length,
      headings: parts.filter((part) => part.matches('h1')).length,
      unnamedOrTwice: names.filter((name, at) => !name || names.indexOf(name) !== at),
    };
  });

for (const thing of everything) {
  const loading = thing.name.startsWith('loading shapes');

  test(`${thing.name}: axe finds nothing`, async ({ page, watch }) => {
    const here = sizesHere(test.info());
    expect(here.some(({ width }) => fits(thing, width))).toBe(true);
    await atEach(page, watch, thing, here, async (_size, at) => {
      // The size tests hide the drawing of "Coming soon", which its box cuts. Here it is part of the page.
      await page.evaluate(() => {
        for (const drawing of document.querySelectorAll<HTMLElement>('.ridge img')) drawing.style.visibility = '';
      });
      await page.mouse.move(0, 0);
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      await drawn(page);

      const found = await axe(page);

      // While shapes show, the heading is hidden from a screen reader as the contract says, so axe's good
      // practice rule for a top heading names the page. It is no WCAG rule, and nothing else may be named.
      expect.soft(found.violations, at).toEqual(loading ? ['page-has-heading-one: html'] : []);
      // The 2.2 rules did run.
      expect(found.ran, at).toContain('target-size');
      // Contrast that axe could not decide is measured by hand. Nothing else may stay open.
      for (const { id, part } of found.incomplete) {
        if (id === 'color-contrast') expect.soft(await paleWords(page, part), `${at}: ${part}`).toEqual([]);
        else expect.soft(`${id}: ${part}`, at).toBe('');
      }
      expect.soft(await frame(page), at).toEqual({
        lang: 'en',
        mains: 1,
        // The words of a heading that is still a shape are hidden from a screen reader.
        headings: loading ? 0 : 1,
        unnamedOrTwice: [],
      });
    });
  });
}

// A check that cannot fail proves nothing: each of these faults is put into a page, and must be named.
test('the three looks name a missing text, pale words, small targets, a second heading and a menu with no name', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/news');
  await expect(page.getByRole('heading', { level: 1, name: 'News' })).toBeVisible();

  await page.getByRole('main').evaluate((main) => {
    const add = <Tag extends keyof HTMLElementTagNameMap>(tag: Tag, style: Partial<CSSStyleDeclaration> = {}) => {
      const part = main.appendChild(document.createElement(tag));
      Object.assign(part.style, style);
      return part;
    };
    add('img').src = '/favicon.svg';
    Object.assign(add('p', { color: 'rgb(200, 200, 200)' }), { id: 'pale', textContent: 'Pale words' });
    const crowd = add('div', { display: 'flex' });
    for (const words of ['a', 'b']) {
      const button = crowd.appendChild(document.createElement('button'));
      button.textContent = words;
      Object.assign(button.style, { width: '12px', height: '12px', fontSize: '8px', padding: '0' });
    }
    add('h1').textContent = 'A second heading';
    add('nav').textContent = 'A menu with no name';
  });
  const found = await axe(page);

  const ids = found.violations.map((violation) => violation.split(':')[0]);
  expect(ids).toEqual(expect.arrayContaining(['color-contrast', 'image-alt', 'target-size']));
  expect(await frame(page)).toMatchObject({ headings: 2, unnamedOrTwice: [''] });
  expect(await paleWords(page, '#pale')).toEqual([expect.stringMatching(/^"Pale words" 1\.\d+ to 1$/)]);
});

// Text stands over a drawing in the welcome area, so every line of it is measured by hand.
for (const size of sizes) {
  test(`at ${size.width} by ${size.height} px every word of the welcome area has its contrast, measured by hand`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    await drawn(page);

    const measures = await wordContrast(page, 'header, main');

    // A phone has the fewest: the name in two lines, the heading and the paragraph.
    expect(measures.length).toBeGreaterThanOrEqual(4);
    expect(measures.filter((measure) => measure.ratio < forWords)).toEqual([]);
  });
}

// The color of every button and link while the pointer is on it, and while it is pressed. Each row is one of
// the list, at the sizes where it exists. Together they hold every look of the "Control states" table.
const looks = [
  '/',
  '/admin',
  'not found',
  'not found, admin',
  'load error',
  'load error, admin',
  'header menu, phone',
  'header menu, tablet',
  'More sheet',
  'admin menu, phone',
  'code page',
];

for (const thing of everything.filter(({ name }) => looks.includes(name))) {
  test(`${thing.name}: hover and pressed colors of its buttons and links keep their contrast`, async ({
    page,
    watch,
  }) => {
    const here = sizesHere(test.info());
    // A button or link with the same words and classes looks the same, so it is read once.
    const read = new Set<string>();
    const faults: string[] = [];
    let changed = 0;

    await atEach(page, watch, thing, here, async (_size, at) => {
      // What the row held back is let go: pointing at a link to the page that failed loads it again.
      await page.unrouteAll();
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      // A press is not let through, so that no page changes and no menu closes.
      await page.evaluate(() => {
        const held = new AbortController();
        window.addEventListener(
          'click',
          (event) => {
            event.preventDefault();
            event.stopImmediatePropagation();
          },
          { capture: true, signal: held.signal },
        );
        window.letClicks = () => held.abort();
      });
      const controls = page.locator(`:is(${thing.words ?? 'body'}) :is(a[href], button):visible`);
      const count = await controls.count();
      expect(count, at).toBeGreaterThan(0);
      for (let index = 0; index < count; index++) {
        const control = controls.nth(index);
        const look = await control.evaluate((element) => `${element.textContent} ${element.className}`);
        if (read.has(look)) continue;
        read.add(look);
        await control.evaluate((element) => element.setAttribute('data-measured', ''));
        // The skip link shows only while it has the focus.
        await control.focus();
        const states: string[] = [];
        for (const state of ['normal', 'hover', 'pressed']) {
          if (state === 'hover') await control.hover();
          if (state === 'pressed') await page.mouse.down();
          const words = (await control.getAttribute('aria-label')) ?? (await control.innerText());
          const name = `${at}: ${words}, ${state}`;
          const measures = await wordContrast(page, '[data-measured]', { stay: true });
          if (measures.length === 0) {
            const color = await control.evaluate((element) => getComputedStyle(element).color);
            const box = (await control.boundingBox())!;
            // A corner of the button's own fill, inside its round edge and beside the icon.
            const fill = await paintedColors(page, { x: box.x + 6, y: box.y + 6, width: 4, height: 4 });
            const worst = Math.min(...fill.map((behind) => ratio(rgb(color), behind)));
            if (worst < forIcons) faults.push(`${name}: icon ${worst.toFixed(2)} to 1`);
            states.push(`${color} ${fill.join(' ')}`);
          } else {
            for (const measure of measures.filter((one) => one.ratio < forWords)) {
              faults.push(`${name}: "${measure.words}" ${measure.ratio} to 1`);
            }
            states.push(measures.map((measure) => `${measure.color} ${measure.ratio}`).join());
          }
        }
        if (new Set(states).size > 1) changed += 1;
        await page.mouse.up();
        await page.mouse.move(0, 0);
        await control.evaluate((element) => element.removeAttribute('data-measured'));
      }
      await page.evaluate(() => window.letClicks!());
    });

    expect(faults).toEqual([]);
    // A phone has no pointer to hover with. Elsewhere the looks of the states did show.
    if (!test.info().project.use.hasTouch) expect(changed).toBeGreaterThan(0);
  });
}

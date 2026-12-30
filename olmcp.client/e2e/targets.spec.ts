// Every control of everything that can be seen: at least 44 by 44 px where it takes the press, and no two of
// them on top of each other (UI-03).
import type { Page } from '@playwright/test';

import { atEach, everything } from './support/pages';
import { layoutsHere, screens } from './support/screens';
import { expect, test } from './support/watch';

const widths = [320, 390, 834, 1440];

// These show words, shapes or a picture, and nothing to press.
const noControls = ['loading shapes, admin', 'start message', 'Coming soon', 'offline page'];

// The number of controls on screen, and what is wrong with them, each named by its words and size.
const look = (page: Page, within = 'body') =>
  page.evaluate((selector) => {
    const found: string[] = [];
    const controls = [...document.querySelectorAll(selector)]
      .flatMap((root) => [...root.querySelectorAll<HTMLElement>('a[href], button, input, select, textarea, summary')])
      .filter(
        (control) =>
          control.checkVisibility({ visibilityProperty: true }) && getComputedStyle(control).clipPath !== 'inset(50%)',
      );

    // A label passes a press on to its box, so the two take it together. A field has its own height.
    const areas = new Map(
      controls.map((control) => {
        const box = control instanceof HTMLInputElement && ['checkbox', 'radio'].includes(control.type);
        return [control, (box ? control.labels?.[0] : undefined) ?? control];
      }),
    );
    const named = (control: HTMLElement) => {
      const words = control.getAttribute('aria-label') ?? areas.get(control)!.textContent.trim();
      const { width, height } = areas.get(control)!.getBoundingClientRect();
      return `"${words || control.id}" (${Math.round(width)} by ${Math.round(height)})`;
    };

    for (const control of controls) {
      const area = areas.get(control)!;
      area.scrollIntoView({ block: 'center', inline: 'center' });
      const box = area.getBoundingClientRect();
      if (box.width < 43.5 || box.height < 43.5) found.push(`${named(control)} is smaller than 44 by 44`);

      // A press at the middle and near the middle of each side lands on it.
      const middle = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
      for (const [x, y] of [
        [middle.x, middle.y],
        [box.left + 2, middle.y],
        [box.right - 2, middle.y],
        [middle.x, box.top + 2],
        [middle.x, box.bottom - 2],
      ] as const) {
        const hit = document.elementFromPoint(x, y);
        if (!hit || !area.contains(hit)) {
          found.push(`${named(control)} does not take a press on all of it: <${hit?.tagName.toLowerCase()}> does`);
          break;
        }
      }

      for (const other of controls) {
        if (other === control || area.contains(other) || areas.get(other)!.contains(control)) continue;
        const next = areas.get(other)!.getBoundingClientRect();
        // A part that stays on screen passes over the page as it scrolls, which the press above covers.
        const stays = (element: Element | null): boolean =>
          element !== null &&
          (['fixed', 'sticky'].includes(getComputedStyle(element).position) || stays(element.parentElement));
        if (stays(area) !== stays(areas.get(other)!)) continue;
        const wide = Math.min(box.right, next.right) - Math.max(box.left, next.left);
        const high = Math.min(box.bottom, next.bottom) - Math.max(box.top, next.top);
        if (wide > 0.5 && high > 0.5) found.push(`${named(control)} overlaps ${named(other)}`);
      }
    }
    window.scrollTo(0, 0);
    return { count: controls.length, found };
  }, within);

// The skip link is there for the keyboard alone, so it is measured while it has the focus.
const skipFaults = async (page: Page) => {
  const skip = page.getByRole('link', { name: 'Skip to main content' });
  await skip.focus();
  const box = (await skip.boundingBox())!;
  const found = box.width < 44 || box.height < 44 ? [`skip link (${box.width} by ${box.height})`] : [];
  await skip.blur();
  return found;
};

for (const thing of everything) {
  test(`${thing.name}: every control is 44 by 44 or more, and none lies on another`, async ({ page, watch }) => {
    const sizes = layoutsHere(
      test.info(),
      screens.filter(({ width }) => widths.includes(width)),
    );
    await atEach(page, watch, thing, sizes, async (_, at) => {
      const { count, found } = await look(page, thing.words);
      expect.soft(count > 0, `${at}: ${count} controls`).toBe(!noControls.includes(thing.name));
      expect.soft(found, at).toEqual([]);
      if (thing.layout && count > 0) expect.soft(await skipFaults(page), at).toEqual([]);
    });
  });
}

// A check that cannot fail proves nothing: each of these faults is put into a page, and must be named.
test('the look at controls names a small one, two on top of each other and one under a part', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/news');
  await expect(page.getByRole('heading', { level: 1, name: 'News' })).toBeVisible();
  expect((await look(page)).found).toEqual([]);

  await page.getByRole('main').evaluate((main) => {
    const add = (words: string, style: Record<string, string>) => {
      const button = main.appendChild(document.createElement('button'));
      button.textContent = words;
      Object.assign(button.style, { display: 'block', width: '8rem', height: '3rem' }, style);
      return button;
    };
    add('Small', { height: '2rem', marginBottom: '3rem' });
    add('Below', {});
    add('Above', { marginTop: '-1rem' });
    add('Under a part', { marginTop: '3rem' });
    const lid = main.appendChild(document.createElement('div'));
    Object.assign(lid.style, { height: '2rem', marginTop: '-2rem', position: 'relative' });
  });

  expect((await look(page)).found.toSorted()).toEqual([
    '"Above" (128 by 48) does not take a press on all of it: <button> does',
    '"Above" (128 by 48) overlaps "Below" (128 by 48)',
    '"Below" (128 by 48) does not take a press on all of it: <button> does',
    '"Below" (128 by 48) overlaps "Above" (128 by 48)',
    '"Small" (128 by 32) is smaller than 44 by 44',
    '"Under a part" (128 by 48) does not take a press on all of it: <div> does',
  ]);
});

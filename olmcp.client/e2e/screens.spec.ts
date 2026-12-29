// Everything that can be seen, at every size of the design contract, and at 320 px with text at 200%.
import type { Page } from '@playwright/test';

import { everything, type Thing } from './support/pages';
import { drawn, hiddenWords, screensHere, sidewaysScroll } from './support/screens';
import { expect, test } from './support/watch';

// The layout changes at 768 and at 1280 px (UI-02).
async function expectLayout(page: Page, layout: NonNullable<Thing['layout']>, width: number, at: string) {
  const range = width < 768 ? 'phone' : width < 1280 ? 'tablet' : 'desktop';
  if (layout === 'admin') {
    // The header of a phone across the screen, the strip of a tablet, the sidebar of a desktop.
    const wanted = { phone: width, tablet: 96, desktop: 280 }[range];
    await expect.poll(async () => (await page.locator('header').boundingBox())?.width, at).toBe(wanted);
    return;
  }
  const header = page.getByRole('banner');
  await expect(page.getByRole('navigation', { name: 'Sections' }), at).toHaveCount(range === 'phone' ? 1 : 0);
  await expect(header.getByRole('button', { name: 'Menu' }), at).toHaveCount(range === 'desktop' ? 0 : 1);
  if (range === 'desktop') await expect(header.getByRole('navigation', { name: 'Main' }), at).toBeVisible();
}

for (const thing of everything) {
  test(`${thing.name}: fits every size, and hides no words at 200% text`, async ({ page, watch }) => {
    const [from, below] = thing.widths ?? [0, Infinity];
    const fits = (width: number) => width >= from && width < below;
    const sizes = screensHere(test.info()).filter(({ width }) => fits(width));
    expect(sizes.length).toBeGreaterThan(0);
    await page.setViewportSize(sizes[0]!);
    const close = await thing.open(page, watch);

    for (const size of sizes) {
      const at = `${size.width} by ${size.height}`;
      await page.setViewportSize(size);
      await drawn(page);
      await thing.again?.(page);
      if (thing.layout) await expectLayout(page, thing.layout, size.width, at);
      expect.soft(await sidewaysScroll(page), at).toEqual([]);
    }

    if (fits(320)) {
      await page.setViewportSize({ width: 320, height: 640 });
      await drawn(page);
      await thing.again?.(page);
      // The size of the text of the page, not a zoom.
      await page.evaluate(() => {
        document.documentElement.style.fontSize = '200%';
      });
      expect.soft(await sidewaysScroll(page), '320 px at 200%').toEqual([]);
      expect.soft(await hiddenWords(page, thing.words), '320 px at 200%').toEqual([]);
    }

    await close?.();
    await watch.allLoaded();
  });
}

// A change of size reaches the app with the next frame of the browser. Without a wait for it, the shared measure
// sees the old layout on the new screen.
test('a measure right after a change of size sees the layout of the new size', async ({ page }) => {
  await page.goto('/admin/users-and-roles');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '200%';
  });
  const sidebar = page.getByRole('banner');

  for (let round = 0; round < 40; round++) {
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect.poll(async () => (await sidebar.boundingBox())?.width).toBe(560);
    await page.setViewportSize({ width: 320, height: 640 });
    expect(await sidewaysScroll(page), `round ${round}`).toEqual([]);
  }
});

// A check that cannot fail proves nothing: each of these faults is put into a page, and must be named.
test('the look for hidden words names words under a part, outside their box and in a box that cuts', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/news');
  await expect(page.getByRole('heading', { level: 1, name: 'News' })).toBeVisible();
  expect(await hiddenWords(page)).toEqual([]);

  await page.getByRole('main').evaluate((main) => {
    const add = (words: string, style: Partial<CSSStyleDeclaration>) => {
      const part = main.appendChild(document.createElement('p'));
      part.textContent = words;
      Object.assign(part.style, style);
      return part;
    };
    add('Under a part', { position: 'relative' });
    const lid = main.appendChild(document.createElement('div'));
    Object.assign(lid.style, { height: '1.5rem', marginTop: '-1.5rem', position: 'relative', background: 'white' });
    add('Averylongwordthatdoesnotfit', { width: '3rem' });
    add('Cut in half by its box', { height: '0.75rem', overflow: 'hidden' });
  });

  expect((await hiddenWords(page)).toSorted()).toEqual([
    '"Averylongwordthatdoesnotfit" stands outside its own box',
    '"Cut in half by its box" is cut',
    '"Cut in half by its box" needs more height than it has',
    '"Under a part" is covered by <div>',
  ]);
});

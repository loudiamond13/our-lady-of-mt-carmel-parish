// The frame after "Skip to main content" (D-327, D-334): one blue line inside the page area, above its content.
import type { Page } from '@playwright/test';

import { pictureOfPart } from './picture';
import { expect } from './watch';

// focus-light. On navy its contrast is 2.4 to 1: D-334 approves that for this one frame only.
export const frameBlue = '36,70,224';

const lines = (width: number) => ({ top: [width], right: [width], bottom: [width], left: [width] });
export const wholeFrame = lines(3);
export const noFrame = lines(0);

export async function skipToMain(page: Page) {
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to main content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
}

// For each side of the page area, how many pixels of one color lie in a row at its edge, as painted. Every
// point along a side is looked at, apart from the corners, and each width that occurs is listed once.
export async function paintedFrame(page: Page, color = frameBlue) {
  const picture = await pictureOfPart(page.getByRole('main'));
  return page.evaluate(
    async ({ data, wanted }) => {
      const bytes = Uint8Array.from(atob(data), (byte) => byte.charCodeAt(0));
      const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
      const { width, height } = bitmap;
      const context = new OffscreenCanvas(width, height).getContext('2d')!;
      context.drawImage(bitmap, 0, 0);
      const pixels = context.getImageData(0, 0, width, height).data;
      const is = (x: number, y: number) => {
        const at = (y * width + x) * 4;
        return pixels.slice(at, at + 3).join() === wanted;
      };
      // At each place of a side, the longest run of the color in the 6 px at the edge.
      const along = (length: number, at: (place: number, depth: number) => [x: number, y: number]) => {
        const widths = new Set<number>();
        for (let place = 6; place < length - 6; place++) {
          let run = 0;
          let longest = 0;
          for (let depth = 0; depth < 6; depth++) {
            run = is(...at(place, depth)) ? run + 1 : 0;
            longest = Math.max(longest, run);
          }
          widths.add(longest);
        }
        return [...widths];
      };
      return {
        top: along(width, (x, depth) => [x, depth]),
        right: along(height, (y, depth) => [width - 1 - depth, y]),
        bottom: along(width, (x, depth) => [x, height - 1 - depth]),
        left: along(height, (y, depth) => [depth, y]),
      };
    },
    { data: picture.toString('base64'), wanted: color },
  );
}

// Where everything on the page stands, from the top of the page. What is fixed over the page, or not shown,
// does not scroll with it and is taken from the top of the screen. To a hundredth of a pixel: a sum of two
// lengths can end in other digits.
export const places = (page: Page) =>
  page.evaluate(() => {
    const fixed = (element: Element | null): boolean =>
      element !== null && (getComputedStyle(element).position === 'fixed' || fixed(element.parentElement));
    return [...document.body.querySelectorAll('*')].map((element) => {
      const { x, y, width, height } = element.getBoundingClientRect();
      const scrolls = element.getClientRects().length > 0 && !fixed(element);
      const lengths = [x, scrolls ? y + scrollY : y, width, height];
      return [element.tagName, ...lengths.map((length) => Math.round(length * 100) / 100)].join(' ');
    });
  });

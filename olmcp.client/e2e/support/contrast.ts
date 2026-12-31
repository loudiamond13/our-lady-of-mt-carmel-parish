// Contrast measured by hand (WCAG 2.2): the color of the words or of a ring against the colors really painted
// behind it. It is for what axe cannot judge, such as words over a drawing, and for states axe does not see.
import type { Page } from '@playwright/test';

import { pictureOf } from './picture';

declare global {
  interface Window {
    measuredWords?: Text[];
    showWords?: () => void;
  }
}

export type Rgb = [red: number, green: number, blue: number];

export function rgb(css: string): Rgb {
  const parts = /^rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)$/.exec(css);
  // A color that lets the background through cannot be measured this way.
  if (!parts || (parts[4] !== undefined && Number(parts[4]) !== 1)) throw new Error(`Not a solid color: ${css}`);
  const color: Rgb = [Number(parts[1]), Number(parts[2]), Number(parts[3])];
  return color;
}

const share = (value: number) =>
  value / 255 <= 0.04045 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4;
const light = ([red, green, blue]: Rgb) => 0.2126 * share(red) + 0.7152 * share(green) + 0.0722 * share(blue);

export function ratio(one: Rgb, other: Rgb): number {
  const [first, second] = [light(one), light(other)];
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

export type Box = { x: number; y: number; width: number; height: number };

/** Each color painted in a box of the screen, once. */
export async function paintedColors(page: Page, clip: Box): Promise<Rgb[]> {
  const picture = await pictureOf(page, clip);
  return page.evaluate(async (data) => {
    const bytes = Uint8Array.from(atob(data), (byte) => byte.charCodeAt(0));
    const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
    const context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d')!;
    context.drawImage(bitmap, 0, 0);
    const pixels = context.getImageData(0, 0, bitmap.width, bitmap.height).data;
    const found = new Map<string, Rgb>();
    for (let at = 0; at < pixels.length; at += 4) {
      const color: Rgb = [pixels[at]!, pixels[at + 1]!, pixels[at + 2]!];
      found.set(color.join(), color);
    }
    return [...found.values()];
  }, picture.toString('base64'));
}

export type Measure = { words: string; color: string; ratio: number };

/**
 * Every line of words inside the parts that match, against the worst color painted behind it. The words are
 * made clear for the picture, so only what lies behind them is left. Each line is scrolled to the middle of
 * the screen. With `stay` it moves only when it is off the screen, so that a pointer stays on it.
 */
export async function wordContrast(page: Page, within: string, { stay = false } = {}): Promise<Measure[]> {
  const count = await page.evaluate((selector) => {
    const unseen = (element: Element): boolean => {
      const { width, height } = element.getBoundingClientRect();
      if ((width <= 1 && height <= 1) || getComputedStyle(element).clipPath === 'inset(50%)') return true;
      return element.parentElement !== null && unseen(element.parentElement);
    };
    const nodes = [...document.querySelectorAll(selector)].flatMap((root) => {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      const found: Text[] = [];
      while (walker.nextNode()) {
        const node = walker.currentNode;
        if (!(node instanceof Text)) continue;
        const parent = node.parentElement!;
        if (node.data.trim() && parent.checkVisibility({ visibilityProperty: true }) && !unseen(parent)) {
          found.push(node);
        }
      }
      return found;
    });
    window.measuredWords = nodes;
    return nodes.length;
  }, within);

  const measures: Measure[] = [];
  for (let at = 0; at < count; at++) {
    const node = await page.evaluate(
      ([index, block]) => {
        const text = window.measuredWords![index]!;
        const parent = text.parentElement!;
        parent.scrollIntoView({ block, inline: 'nearest' });
        const range = document.createRange();
        range.selectNodeContents(text);
        // Whole pixels inside the line, so that nothing beside it is read.
        const lines = [...range.getClientRects()].flatMap(({ left, top, right, bottom }) => {
          const x = Math.ceil(Math.max(left, 0));
          const y = Math.ceil(Math.max(top, 0));
          const width = Math.floor(Math.min(right, window.innerWidth)) - x;
          const height = Math.floor(Math.min(bottom, window.innerHeight)) - y;
          return width > 0 && height > 0 ? [{ x, y, width, height }] : [];
        });
        const color = getComputedStyle(parent).color;
        // Every word on the page, since lines this close reach into each other. A made style sheet is not
        // inline, so the content policy lets it through.
        const clear = new CSSStyleSheet();
        clear.replaceSync('* { color: transparent !important; }');
        document.adoptedStyleSheets = [...document.adoptedStyleSheets, clear];
        window.showWords = () => {
          document.adoptedStyleSheets = document.adoptedStyleSheets.filter((sheet) => sheet !== clear);
        };
        return { words: text.data.trim(), color, lines };
      },
      [at, stay ? 'nearest' : 'center'] as const,
    );
    const behind: Rgb[] = [];
    for (const line of node.lines) behind.push(...(await paintedColors(page, line)));
    await page.evaluate(() => window.showWords!());
    // Words that are not on screen cannot be measured, and that is a fault of its own.
    const worst = behind.length === 0 ? 0 : Math.min(...behind.map((color) => ratio(rgb(node.color), color)));
    measures.push({ words: node.words, color: node.color, ratio: Math.round(worst * 100) / 100 });
  }
  return measures;
}

import type { Page, TestInfo } from '@playwright/test';

import { expect, runsScripts } from './watch';

// The sizes of the design contract (03-UI-SPEC.md, "Screen sizes").
export const screens = [
  { width: 320, height: 640 },
  { width: 390, height: 844 },
  { width: 767, height: 1024 },
  { width: 768, height: 1024 },
  { width: 834, height: 1194 },
  { width: 1180, height: 820 },
  { width: 1279, height: 800 },
  { width: 1280, height: 800 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
  { width: 844, height: 390 },
];

// A phone project differs by touch and by how it reads the width tag of a page, which only the sizes of a phone
// meet: it goes through those. A desktop project goes through every size.
export const screensHere = (info: TestInfo, sizes = screens) =>
  info.project.use.hasTouch ? sizes.filter(({ width, height }) => width < 768 || height < 500) : sizes;

// The given sizes. On a phone project those of a phone, and the tablet layout as it shows on a phone held sideways.
export const layoutsHere = (info: TestInfo, sizes: typeof screens) =>
  info.project.use.hasTouch ? screensHere(info, [...sizes, { width: 844, height: 390 }]) : sizes;

// The app learns of a new size with the next frame of the browser, so the layout of that size is there only after
// it. With scripts off no frame is ever reported, and no script has a layout to change.
export async function drawn(page: Page) {
  if (!runsScripts(page)) return;
  await page.evaluate(
    () =>
      new Promise<void>((done) => {
        requestAnimationFrame(() => requestAnimationFrame(() => done()));
      }),
  );
}

// The browser's own promise for this can wait for the whole page in WebKit, and never ends with scripts off.
export const fontsThere = (page: Page) => expect.poll(() => page.evaluate(() => document.fonts.status)).toBe('loaded');

// Empty when the page has no sideways scroll. A page can hide its scroll, so each visible element is
// measured too.
export async function sidewaysScroll(page: Page): Promise<string[]> {
  await drawn(page);
  // Words have another width before their font is there. Leaving the page too early also cuts the font off.
  await fontsThere(page);
  const screen = page.viewportSize()?.width ?? 0;
  return page.evaluate((width) => {
    const root = document.documentElement;
    // A scroll bar takes a part of the screen.
    const edge = Math.min(root.clientWidth, width);
    const found = root.scrollWidth > edge ? [`the page is ${root.scrollWidth} px wide, the screen ${edge} px`] : [];
    for (const element of document.body.querySelectorAll('*')) {
      const box = element.getBoundingClientRect();
      const seen = box.width > 0 && box.height > 0 && element.checkVisibility({ visibilityProperty: true });
      // Half a pixel is rounding.
      if (seen && box.right > edge + 0.5) {
        found.push(`<${element.tagName.toLowerCase()}> ends at ${Math.round(box.right)} px, the screen at ${edge} px`);
      }
      // A box of 1 px is the one that screen readers alone hear.
      if (seen && box.width > 1 && box.left < -0.5) {
        found.push(`<${element.tagName.toLowerCase()}> starts ${Math.round(-box.left)} px left of the screen`);
      }
    }
    return found;
  }, screen);
}

// Words that are cut off or lie under something else, at the present size. Each line is scrolled into view first:
// what can be scrolled free is not covered.
export function hiddenWords(page: Page, within = 'body'): Promise<string[]> {
  return page.evaluate((selector) => {
    const all = [...document.querySelectorAll<HTMLElement | SVGElement>('body *')];
    // A part that lets a press pass would be passed by the look for what lies on top too.
    const before = all.map((element) => element.style.pointerEvents);
    for (const element of all) element.style.pointerEvents = 'auto';
    const found = new Set<string>();
    // Only screen readers have it: a box of 1 px or one clipped to nothing.
    const unseen = (element: Element): boolean => {
      const { width, height } = element.getBoundingClientRect();
      if ((width <= 1 && height <= 1) || getComputedStyle(element).clipPath === 'inset(50%)') return true;
      return element.parentElement !== null && unseen(element.parentElement);
    };
    const texts = [...document.querySelectorAll(selector)].flatMap((root) => {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      const nodes: Text[] = [];
      while (walker.nextNode()) if (walker.currentNode instanceof Text) nodes.push(walker.currentNode);
      return nodes;
    });

    for (const node of texts) {
      const parent = node.parentElement!;
      const words = node.data.trim();
      if (!words || !parent.checkVisibility({ visibilityProperty: true }) || unseen(parent)) continue;
      const style = getComputedStyle(parent);
      if (style.color === 'rgba(0, 0, 0, 0)') continue;
      const say = (what: string) => found.add(`"${words}" ${what}`);
      // The needed size against the real one.
      const clipping = ['hidden', 'clip'];
      if (clipping.includes(style.overflowX) && parent.scrollWidth > parent.clientWidth + 1)
        say('needs more width than it has');
      if (clipping.includes(style.overflowY) && parent.scrollHeight > parent.clientHeight + 1)
        say('needs more height than it has');

      const range = document.createRange();
      range.selectNodeContents(node);
      const lines = () => [...range.getClientRects()].filter((line) => line.width > 1);
      for (let at = 0; at < lines().length; at++) {
        parent.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        window.scrollBy(0, lines()[at]!.top - window.innerHeight * 0.3);
        const line = lines()[at]!;
        const screen = document.documentElement.clientWidth;
        if (line.left < -0.5 || line.right > screen + 0.5) say('ends beyond the screen');
        const own = parent.getBoundingClientRect();
        if (style.display !== 'inline' && (line.left < own.left - 1 || line.right > own.right + 1)) {
          say('stands outside its own box');
        }
        for (let around: Element | null = parent; around; around = around.parentElement) {
          if (around === document.body || around === document.documentElement) break;
          const { overflowX, overflowY } = getComputedStyle(around);
          const box = around.getBoundingClientRect();
          // Sideways, a part that scrolls hides words too: nothing may scroll that way.
          if (overflowX !== 'visible' && (line.left < box.left - 0.5 || line.right > box.right + 0.5)) say('is cut');
          if (clipping.includes(overflowY) && (line.top < box.top - 1 || line.bottom > box.bottom + 1)) say('is cut');
        }
        // Points every 6 px along the middle of the line, a little above and below it too.
        const across = [line.right - 1];
        for (let x = line.left + 1; x < line.right - 1; x += 6) across.push(x);
        for (const share of [0.35, 0.5, 0.65]) {
          for (const x of across) {
            const top = document.elementFromPoint(x, line.top + line.height * share);
            if (top && (parent.contains(top) || top.contains(parent))) continue;
            say(top ? `is covered by <${top.tagName.toLowerCase()}>` : 'cannot be brought into view');
          }
        }
      }
    }
    all.forEach((element, index) => {
      element.style.pointerEvents = before[index]!;
    });
    window.scrollTo(0, 0);
    return [...found];
  }, within);
}

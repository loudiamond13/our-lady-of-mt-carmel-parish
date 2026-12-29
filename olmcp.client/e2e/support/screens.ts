import type { Page } from '@playwright/test';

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

type Shown = { address: string; heading: string; unknownToServer?: true };

// The pages that exist now, each with its heading. A new page is added here.
export const pages: Shown[] = [
  { address: '/', heading: 'Our Lady of Mt. Carmel Parish' },
  { address: '/news', heading: 'News' },
  { address: '/mass-times', heading: 'Mass Times' },
  { address: '/bulletin-board', heading: 'Bulletin Board' },
  { address: '/sacraments', heading: 'Sacraments' },
  { address: '/about', heading: 'About' },
  { address: '/contact', heading: 'Contact' },
  { address: '/give', heading: 'Give' },
  { address: '/plan-a-visit', heading: 'Plan a Visit' },
  { address: '/mass-intentions', heading: 'Mass Intentions' },
  { address: '/privacy', heading: 'Privacy' },
  { address: '/staff-sign-in', heading: 'Staff sign in' },
  { address: '/sign-out', heading: 'Sign out' },
  { address: '/no-such-page', heading: 'We could not find that page.', unknownToServer: true },
];

// The server answers 404 for an address it does not know. There the home page is loaded, and the
// app itself goes on to the address.
export async function openPage(page: Page, shown: Shown, options?: Parameters<Page['goto']>[1]) {
  await page.goto(shown.unknownToServer ? '/' : shown.address, options);
  if (!shown.unknownToServer) return;
  await page.evaluate((address) => {
    history.pushState(null, '', address);
    dispatchEvent(new PopStateEvent('popstate'));
  }, shown.address);
}

// The app learns of a new size with the next frame of the browser, so the layout of that size is there only after
// it. With scripts off no frame is ever reported, and no script has a layout to change.
export const drawn = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<void>((done) => {
        if (matchMedia('(scripting: none)').matches) done();
        else requestAnimationFrame(() => requestAnimationFrame(() => done()));
      }),
  );

// Empty when the page has no sideways scroll. A page can hide its scroll, so each visible element is
// measured too.
export async function sidewaysScroll(page: Page): Promise<string[]> {
  await drawn(page);
  // Words have another width before their font is there. Leaving the page too early also cuts the font off.
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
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
    }
    return found;
  }, screen);
}

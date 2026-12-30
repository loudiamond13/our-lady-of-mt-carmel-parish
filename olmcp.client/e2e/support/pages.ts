// One list of everything that can be seen: every page and message, each open menu, the pages of the lock and the
// offline page. The addresses come from the lists of the app, so a new page is in it by itself.
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import type { Page } from '@playwright/test';

import { lockedOrigin } from '../../playwright.config';
import { notFoundHeading, pageList } from '../../src/core/routes/pageList';
import { adminPageList } from './adminPages';
import { drawn } from './screens';
import { expect, type Watch } from './watch';

type Shown = { address: string; heading: string; unknownToServer?: true };

/** The public pages, and one address that is not known. */
export const pages: Shown[] = [
  ...pageList.map(({ address, heading }) => ({ address, heading })),
  { address: '/no-such-page', heading: notFoundHeading, unknownToServer: true },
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

type Close = () => Promise<void>;

export type Thing = {
  name: string;
  /** The header and menus that must be those of the screen's size. */
  layout?: 'public' | 'admin';
  /** The widths at which it exists: from the first, below the second. */
  widths?: readonly [from: number, below: number];
  /** Opens it, once, at a size where it exists. What it hands back lets go of what it holds. */
  open: (page: Page, watch: Watch) => Promise<Close | void>;
  /** Brings back what a change of size closed. */
  again?: (page: Page) => Promise<void>;
  /** Where its words are read, when a part of it lies over the rest of the page. */
  words?: string;
  /** Where the site's own files are not served: its origin, and whether it uses the site's fonts. */
  from?: 'lock' | 'file';
};

const phone = [0, 768] as const;
const tablet = [768, 1280] as const;

const heading = (page: Page, name: string) => page.getByRole('heading', { level: 1, name, exact: true });
const couldNotLoad = 'This page could not load.';
const parish = 'Our Lady of Mt. Carmel Parish';

const shown = async (page: Page, address: string, title: string) => {
  await page.goto(address);
  await expect(heading(page, title)).toBeVisible();
};

// The answer for one built file fails, as on a weak connection.
const failFile = (page: Page, watch: Watch, name: string) =>
  page.route(`**/assets/${name}-*.js`, async (route) => {
    watch.expectFailedScript(route.request().url(), 1);
    await route.fulfill({ status: 503, body: '' });
  });

// One built file does not come until the close, so the shapes of a slow page stay.
async function hold(page: Page, name: string, address: string): Promise<Close> {
  let release!: () => void;
  const held = new Promise<void>((done) => {
    release = done;
  });
  await page.route(`**/assets/${name}-*.js`, async (route) => {
    await held;
    await route.continue();
  });
  // Firefox and WebKit call the page loaded only when the held file is there.
  await page.goto(address, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.animate-skeleton').filter({ visible: true }).first()).toBeVisible();
  return async () => {
    release();
    await expect(page.locator('.animate-skeleton')).toHaveCount(0);
  };
}

/** The menus of the headers slide (D-352, D-354). This moves them to where they stop. */
export const arrived = (page: Page) =>
  page.evaluate(() => {
    for (const animation of document.getAnimations()) if (animation instanceof CSSTransition) animation.finish();
  });

// The menu opens from its button. A change to another range of sizes closes it (D-295).
const menu = (button: (page: Page) => ReturnType<Page['getByRole']>) => async (page: Page) => {
  if ((await button(page).getAttribute('aria-expanded')) !== 'true') await button(page).click();
  await expect(button(page)).toHaveAttribute('aria-expanded', 'true');
  await arrived(page);
};
const headerMenu = menu((page) => page.getByRole('banner').getByRole('button', { name: 'Menu' }));
const moreSheet = menu((page) =>
  page.getByRole('navigation', { name: 'Sections' }).getByRole('button', { name: 'More' }),
);

const openMenu = (address: string, title: string, open: (page: Page) => Promise<void>) => async (page: Page) => {
  await shown(page, address, title);
  await open(page);
};

async function comingSoon(page: Page) {
  await page.goto(`${lockedOrigin}/`);
  await expect(heading(page, parish)).toBeVisible();
  // On a narrow screen the ridgeline drawing is wider than its box, which cuts it: the contract shows the middle
  // of the drawing there. So the box is measured and the drawing inside it is not.
  await expect(page.locator('.ridge')).toHaveCSS('overflow-x', 'hidden');
  await page.locator('.ridge img').evaluate((drawing) => {
    drawing.style.visibility = 'hidden';
  });
}

async function codePage(page: Page) {
  await page.goto(`${lockedOrigin}/preview`);
  await expect(page.getByRole('checkbox', { name: 'Show code' })).toBeVisible();
}

// An empty code is no try, so it uses up none of the 20 wrong codes of a run (see lock.spec.ts).
async function codePageWithError(page: Page, watch: Watch) {
  watch.expectBadStatus(`${lockedOrigin}/preview`, 400);
  await codePage(page);
  await page.getByRole('button', { name: 'Open the website' }).click();
  // The next page can have its button under the pointer.
  await page.mouse.move(0, 0);
  await expect(page.getByText('Enter the code.')).toBeVisible();
  await expect(page.getByRole('checkbox', { name: 'Show code' })).toBeVisible();
}

const offlinePage = pathToFileURL(join(import.meta.dirname, '../../../tools/deploy/app_offline.htm')).href;

export const everything: readonly Thing[] = [
  ...pageList.map(({ address, heading: title }): Thing => ({
    name: address,
    layout: 'public',
    open: (page) => shown(page, address, title),
  })),
  ...adminPageList.map(({ address, heading: title }): Thing => ({
    name: address,
    layout: 'admin',
    open: (page) => shown(page, address, title),
  })),
  {
    name: 'not found',
    layout: 'public',
    open: async (page, watch) => {
      watch.expectBadStatus('/no-such-page', 404);
      await shown(page, '/no-such-page', notFoundHeading);
    },
  },
  {
    name: 'not found, admin',
    layout: 'admin',
    open: async (page, watch) => {
      watch.expectBadStatus('/admin/x', 404);
      await shown(page, '/admin/x', notFoundHeading);
    },
  },
  {
    name: 'load error',
    layout: 'public',
    open: async (page, watch) => {
      await failFile(page, watch, 'NotReadyPage');
      await shown(page, '/news', couldNotLoad);
    },
  },
  {
    name: 'load error, admin',
    layout: 'admin',
    open: async (page, watch) => {
      await failFile(page, watch, 'AdminNotReadyPage');
      await shown(page, '/admin/mass-schedule', couldNotLoad);
    },
  },
  { name: 'loading shapes', layout: 'public', open: (page) => hold(page, 'NotReadyPage', '/news') },
  { name: 'loading shapes, home', layout: 'public', open: (page) => hold(page, 'HomePage', '/') },
  { name: 'loading shapes, admin', layout: 'admin', open: (page) => hold(page, 'AdminLayout', '/admin') },
  {
    name: 'start message',
    open: async (page, watch) => {
      await failFile(page, watch, 'index');
      await page.goto('/');
      // It is pure style and waits 15 seconds, so the browser's own animation is moved to its end.
      await page.locator('.start-message').evaluate((element) => {
        for (const animation of element.getAnimations()) animation.finish();
      });
      await expect(heading(page, parish)).toBeVisible();
    },
  },
  {
    name: 'header menu, phone',
    layout: 'public',
    widths: phone,
    open: openMenu('/news', 'News', headerMenu),
    again: headerMenu,
  },
  {
    name: 'header menu, tablet',
    layout: 'public',
    widths: tablet,
    open: openMenu('/news', 'News', headerMenu),
    again: headerMenu,
  },
  {
    name: 'More sheet',
    layout: 'public',
    widths: phone,
    open: openMenu('/news', 'News', moreSheet),
    again: moreSheet,
    // The sheet lies over the page until it is closed.
    words: 'nav[aria-label="More"], nav[aria-label="Sections"]',
  },
  {
    name: 'admin menu, phone',
    layout: 'admin',
    widths: phone,
    open: openMenu('/admin', 'Dashboard', headerMenu),
    again: headerMenu,
    // The panel lies over the page until it is closed.
    words: 'nav[aria-label="Admin"]',
  },
  { name: 'Coming soon', from: 'lock', open: comingSoon },
  { name: 'code page', from: 'lock', open: codePage },
  { name: 'code page with an error', from: 'lock', open: codePageWithError },
  {
    name: 'code page with its longest error',
    from: 'lock',
    open: async (page, watch) => {
      await codePageWithError(page, watch);
      // The words of too many tries, put into the error that is shown. No code is sent for them.
      await page.locator('#code-error').evaluate((error) => {
        error.textContent = 'Too many tries. Wait 15 minutes, then try again.';
      });
    },
  },
  {
    name: 'offline page',
    from: 'file',
    open: async (page) => {
      await page.goto(offlinePage);
      await expect(heading(page, parish)).toBeVisible();
    },
  },
];

export const fits = ({ widths: [from, below] = [0, Infinity] }: Thing, width: number) => width >= from && width < below;

export type Size = { width: number; height: number };

/** Opens it once, and then goes to each of the sizes at which it exists. */
export async function atEach<Step extends Size>(
  page: Page,
  watch: Watch,
  thing: Thing,
  sizes: readonly Step[],
  look: (size: Step, at: string) => Promise<void>,
) {
  const here = sizes.filter(({ width }) => fits(thing, width));
  // Nothing measured is no pass.
  expect(here, `${thing.name} exists at none of the sizes`).not.toEqual([]);
  await page.setViewportSize(here[0]!);
  const close = await thing.open(page, watch);
  for (const size of here) {
    await page.setViewportSize(size);
    await drawn(page);
    await thing.again?.(page);
    await look(size, `${size.width} by ${size.height}`);
  }
  await close?.();
  await watch.allLoaded();
}

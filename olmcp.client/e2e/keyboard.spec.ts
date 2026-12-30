// The site without a mouse: a test for each row of the keyboard table of the contract ("Keyboard and screen
// reader rules, both shells"), and a walk with Tab through each layout. Keys are really pressed. The mouse is
// used only for the row about pressing outside.
import type { Locator, Page } from '@playwright/test';

import { ratio, rgb } from './support/contrast';
import { paintedFrame, wholeFrame } from './support/mainFrame';
import { arrived, everything } from './support/pages';
import { drawn } from './support/screens';
import { expect, test, type Watch } from './support/watch';

const parish = 'Our Lady of Mt. Carmel Parish';
const phone = { width: 390, height: 844 };
const tablet = { width: 834, height: 1194 };
const desktop = { width: 1440, height: 900 };

const heading = (page: Page, name: string) => page.getByRole('heading', { level: 1, name, exact: true });
// WebKit on a Mac skips links with Tab and reaches them with Alt and Tab. The browser is asked which it does.
let tab = 'Tab';
let shiftTab = 'Shift+Tab';

test.beforeAll(async ({ browser }) => {
  const page = await browser.newPage();
  await page.setContent('<a href="#">A link</a>');
  await page.keyboard.press('Tab');
  if ((await page.locator('a:focus').count()) === 0) [tab, shiftTab] = ['Alt+Tab', 'Alt+Shift+Tab'];
  await page.close();
});

const bannerMenu = (page: Page) => page.getByRole('banner').getByRole('button', { name: 'Menu', exact: true });

async function open(page: Page, address: string) {
  await page.goto(address);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await drawn(page);
}

// What has the focus, or null when it has left the page.
const focused = (page: Page) =>
  page.evaluate(() => {
    const element = document.activeElement;
    if (!(element instanceof HTMLElement) || element === document.body) return null;
    const labels = element instanceof HTMLInputElement ? [...(element.labels ?? [])] : [];
    const words = (labels.length > 0 ? labels.map((label) => label.innerText).join(' ') : element.innerText)
      .replaceAll(/\s+/g, ' ')
      .trim();
    const { left, top, right, bottom } = element.getBoundingClientRect();
    let fixed = false;
    for (let at: Element | null = element; at; at = at.parentElement) {
      fixed ||= getComputedStyle(at).position === 'fixed';
    }
    const hit = document.elementFromPoint((left + right) / 2, (top + bottom) / 2);
    return {
      tag: element.tagName,
      words,
      name: element.getAttribute('aria-label') ?? words,
      hidden:
        !element.checkVisibility({ visibilityProperty: true, opacityProperty: true }) ||
        element.closest('[aria-hidden="true"], [inert], [hidden]') !== null,
      covered: !hit || !element.contains(hit),
      left,
      right,
      // From the top of the page, so that stops compare after a scroll.
      top: top + window.scrollY,
      bottom: bottom + window.scrollY,
      fixed,
    };
  });

type Stop = NonNullable<Awaited<ReturnType<typeof focused>>>;

// The focus ring of what has the focus, as painted: at least 2 px, whole on all four sides, and 3 to 1
// against what is inside and outside it. A part that is fixed over the page has no surface of its own around
// it: what shows there is whatever has scrolled behind. For it the gap inside the ring counts, on most of
// each side.
async function ringFaults(page: Page): Promise<string[]> {
  // A menu that is closing still moves the page.
  await arrived(page);
  const ring = await page.evaluate(() => {
    const element = document.activeElement!;
    const style = getComputedStyle(element);
    const { x, y, width, height } = element.getBoundingClientRect();
    let fixed = false;
    for (let at: Element | null = element; at; at = at.parentElement) {
      fixed ||= getComputedStyle(at).position === 'fixed';
    }
    return {
      fixed,
      line: style.outlineStyle,
      thick: Number.parseFloat(style.outlineWidth),
      offset: Number.parseFloat(style.outlineOffset),
      color: style.outlineColor,
      box: { x, y, width, height },
      screen: { width: document.documentElement.clientWidth, height: window.innerHeight },
    };
  });
  if (ring.line !== 'solid' || ring.thick < 2) return [`no ring: ${ring.line}, ${ring.thick} px`];
  const { box, offset, thick, screen } = ring;
  const reach = offset + thick + 2;
  const x = Math.max(0, Math.floor(box.x - reach));
  const y = Math.max(0, Math.floor(box.y - reach));
  const clip = {
    x,
    y,
    width: Math.min(screen.width, Math.ceil(box.x + box.width + reach)) - x,
    height: Math.min(screen.height, Math.ceil(box.y + box.height + reach)) - y,
  };

  // Points along each side, away from the round corners: on the ring, in the gap inside it and just outside.
  const distances = { ring: offset + thick / 2, inside: offset / 2, outside: offset + thick + 1 };
  const points: { side: string; part: keyof typeof distances; x: number; y: number }[] = [];
  for (const side of ['top', 'right', 'bottom', 'left'] as const) {
    const flat = side === 'top' || side === 'bottom';
    const length = flat ? box.width : box.height;
    const corner = Math.min(14, length / 3);
    for (let along = corner; along <= length - corner; along += 4) {
      for (const part of ['ring', 'inside', 'outside'] as const) {
        const away = distances[part];
        const across = {
          top: box.y - away,
          bottom: box.y + box.height + away,
          left: box.x - away,
          right: box.x + box.width + away,
        }[side];
        const at = flat ? { x: box.x + along, y: across } : { x: across, y: box.y + along };
        points.push({ side, part, x: Math.floor(at.x), y: Math.floor(at.y) });
      }
    }
  }
  const cut = points.find(
    (point) =>
      point.part === 'ring' && (point.x < 0 || point.y < 0 || point.x >= screen.width || point.y >= screen.height),
  );
  if (cut) return [`the ring leaves the screen at the ${cut.side}`];

  const picture = await page.screenshot({ clip, scale: 'css' });
  const colors = await page.evaluate(
    async ({ data, wanted }) => {
      const bytes = Uint8Array.from(atob(data), (byte) => byte.charCodeAt(0));
      const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
      const context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d')!;
      context.drawImage(bitmap, 0, 0);
      // Read once: a browser warns about many reads.
      const pixels = context.getImageData(0, 0, bitmap.width, bitmap.height).data;
      return wanted.map(([across, down]) => {
        const at = (down * bitmap.width + across) * 4;
        return [pixels[at]!, pixels[at + 1]!, pixels[at + 2]!] as const;
      });
    },
    { data: picture.toString('base64'), wanted: points.map((point) => [point.x - x, point.y - y] as const) },
  );

  const own = rgb(ring.color);
  const faults = new Set<string>();
  // By side and part: how many points were read, and those that stand out too little.
  const read = new Map<string, { all: number; pale: string[] }>();
  points.forEach((point, at) => {
    const [red, green, blue] = colors[at]!;
    // Nothing beside the screen is painted.
    if (point.x < 0 || point.y < 0 || point.x >= screen.width || point.y >= screen.height) return;
    if (point.part === 'ring') {
      if (red !== own[0] || green !== own[1] || blue !== own[2]) {
        faults.add(`the ring is not painted at the ${point.side}: ${red},${green},${blue} lies there`);
      }
      return;
    }
    if (ring.fixed && point.part === 'outside') return;
    const place = `${point.part} at the ${point.side}`;
    const found = read.get(place) ?? { all: 0, pale: [] };
    found.all += 1;
    if (ratio(own, [red, green, blue]) < 3) found.pale.push(`${red},${green},${blue}`);
    read.set(place, found);
  });
  for (const [place, { all, pale }] of read) {
    if (pale.length > (ring.fixed ? all / 2 : 0)) faults.add(`the ring is below 3 to 1 ${place}, against ${pale[0]}`);
  }
  return [...faults];
}

// Everything that must hold at a stop: on screen and free, its ring, and a name with the words that are seen.
async function checkStop(page: Page, stop: Stop, at: string) {
  expect.soft([stop.hidden, stop.covered], `${at}: ${stop.name}, hidden or covered`).toEqual([false, false]);
  expect.soft(await ringFaults(page), `${at}: ${stop.name}`).toEqual([]);
  const words = stop.words.replaceAll(/[$()*+.?[\\\]^{|}]/g, String.raw`\$&`).replaceAll(' ', String.raw`\s*`);
  await expect.soft(page.locator(':focus'), at).toHaveAccessibleName(new RegExp(words, 'i'));
}

// Presses the key until the focus leaves the page. A page that never lets it go is a trap.
async function walk(page: Page, key: string, look?: (stop: Stop) => Promise<void>) {
  const stops: Stop[] = [];
  for (let presses = 0; presses < 40; presses++) {
    await page.keyboard.press(key);
    const stop = await focused(page);
    if (!stop) return stops;
    stops.push(stop);
    await look?.(stop);
  }
  throw new Error(`the focus never left the page: ${stops.map((stop) => stop.name).join(', ')}`);
}

async function tabTo(page: Page, target: Locator) {
  for (let presses = 0; presses < 40; presses++) {
    await page.keyboard.press(tab);
    if (await target.evaluate((element) => element === document.activeElement)) return;
  }
  throw new Error('Tab never reached it.');
}

const skip = 'Skip to main content';
const footer = ['Mass Intentions', 'Privacy', 'Staff sign in'];
const sections = ['Home', 'Mass', 'News', 'Bulletin', 'More'];
const mainMenu = ['Mass Times', 'News', 'Bulletin Board', 'Sacraments', 'About', 'Contact'];
const moreLinks = ['Sacraments', 'About', 'Contact', 'Give Online'];
const adminItems = [
  'Dashboard',
  'Parish Information',
  'Pages and Links',
  'Mass Schedule',
  'News and Bulletin Board',
  'Weekly Bulletins (PDF)',
  'Users and Roles',
];

// Each stop after the one before it: further down, or to the right on the same line. A menu that is fixed
// over the page comes last.
function outOfOrder(stops: Stop[]) {
  return stops.flatMap((stop, at) => {
    const before = stops[at - 1];
    // The skip link lies over the page.
    if (!before || before.name === skip) return [];
    if (!before.fixed && stop.fixed) return [];
    const right = stop.left >= before.right - 1 && stop.top < before.bottom && stop.bottom > before.top;
    const fine = before.fixed === stop.fixed && (stop.top >= before.bottom - 1 || right);
    return fine ? [] : [`"${stop.name}" after "${before.name}"`];
  });
}

const headers = [
  { size: phone, header: ['Our Lady of Mt. Carmel', 'Menu'], below: [...footer, ...sections] },
  { size: tablet, header: [parish, 'Mass Times', 'Give Online', 'Menu'], below: footer },
  { size: desktop, header: [parish, ...mainMenu, 'Give Online'], below: footer },
];

const adminStops = [
  { size: phone, stops: ['Menu'] },
  // D-293: a tablet hears the full names, and two that hold the word it shows.
  { size: tablet, stops: ['Home, Dashboard', ...adminItems.slice(1), 'View site, public', 'Sign out'] },
  { size: desktop, stops: [...adminItems, 'View public site', 'Sign out'] },
];

// The content of each walked page, for a layout with room for buttons (D-290) and for a phone.
const walked = [
  { address: '/', main: ['See Mass Times', 'Plan a Visit'], onPhone: [] as string[] },
  { address: '/news', main: [], onPhone: [] },
  { address: 'not found', main: ['Go to the home page', 'Mass Times', 'News'], onPhone: null },
];

async function goTo(page: Page, watch: Watch, address: string) {
  if (address.startsWith('/')) await open(page, address);
  else await everything.find((thing) => thing.name === address)!.open(page, watch);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
}

// Walks to the end with Tab and back with Shift and Tab.
async function walkBothWays(page: Page, expected: string[], at: string) {
  const stops = await walk(page, tab, (stop) => checkStop(page, stop, at));

  expect(
    stops.map((stop) => stop.name),
    at,
  ).toEqual(expected);
  expect(outOfOrder(stops), at).toEqual([]);
  const back = await walk(page, shiftTab);
  expect(
    back.map((stop) => stop.name),
    `${at}, back`,
  ).toEqual(expected.toReversed());
}

for (const { size, header, below } of headers) {
  for (const { address, main, onPhone } of walked) {
    test(`at ${size.width} px Tab walks ${address} in the order on screen, and back`, async ({ page, watch }) => {
      await page.setViewportSize(size);
      await goTo(page, watch, address);
      // A phone has no buttons on its home page. The links of "not found" are the same everywhere.
      const content = size === phone ? (onPhone ?? main) : main;

      await walkBothWays(page, [skip, ...header, ...content, ...below], `${size.width} px`);
      await watch.allLoaded();
    });
  }
}

for (const { size, stops } of adminStops) {
  test(`at ${size.width} px Tab walks /admin in the order on screen, and back`, async ({ page, watch }) => {
    await page.setViewportSize(size);
    await open(page, '/admin');

    await walkBothWays(page, [skip, ...stops], `${size.width} px`);
    await watch.allLoaded();
  });
}

// The other messages and the code page, from where their focus starts.
const messages = [
  { name: 'load error', first: 'Try again' },
  { name: 'load error, admin', first: 'Try again' },
  { name: 'not found, admin', first: 'Skip to main content' },
  { name: 'code page', first: 'Preview code' },
];

for (const { name, first } of messages) {
  test(`${name}: every stop has its ring, a name with its words, and Tab gets out`, async ({ page, watch }) => {
    await page.setViewportSize(desktop);
    await everything.find((thing) => thing.name === name)!.open(page, watch);
    // The file that failed is let go: focus on a link to its page loads it again.
    await page.unrouteAll();
    await page.evaluate(() => document.fonts.ready.then(() => undefined));

    const stops = await walk(page, tab, (stop) => checkStop(page, stop, name));

    if (name === 'code page') {
      expect(stops.map((stop) => stop.words)).toEqual([first, 'Show code', 'Open the website']);
      await page.keyboard.press(tab);
      await expect(page.getByLabel(first)).toBeFocused();
    } else {
      expect(stops.map((stop) => stop.name)).toContain(first);
    }
    await watch.allLoaded();
  });
}

// A check that cannot fail proves nothing: each of these rings is wrong, and must be named.
test('the look at a focus ring names a missing, pale or covered ring', async ({ page }) => {
  await page.setViewportSize(phone);
  await open(page, '/news');
  const link = page.getByRole('link', { name: 'Privacy' });
  await tabTo(page, link);
  expect(await ringFaults(page)).toEqual([]);
  const broken = async (css: Partial<CSSStyleDeclaration>) => {
    await link.evaluate((element, style) => Object.assign(element.style, style), css);
    const faults = await ringFaults(page);
    await link.evaluate((element) => element.removeAttribute('style'));
    return faults.join('; ');
  };

  expect(await broken({ outlineStyle: 'none' })).toContain('no ring');
  expect(await broken({ outlineColor: 'rgb(38, 58, 117)' })).toContain('below 3 to 1');
  await link.evaluate((element) => {
    const lid = element.parentElement!.appendChild(document.createElement('span'));
    Object.assign(element.parentElement!.style, { position: 'relative' });
    Object.assign(lid.style, { position: 'absolute', top: '-6px', left: '0', width: '100%', height: '10px' });
    lid.style.background = 'rgb(11, 27, 69)';
  });
  expect((await ringFaults(page)).join('; ')).toContain('the ring is not painted at the top');
});

// Row 1: "First Tab on a page".
for (const size of [phone, tablet, desktop]) {
  for (const address of ['/news', '/admin']) {
    test(`at ${size.width} px the first Tab on ${address} shows the skip link, and Enter goes to the main area`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      await open(page, address);
      const link = page.getByRole('link', { name: skip });
      // Out of sight until it has the focus.
      await expect(link).toHaveCSS('clip-path', 'inset(50%)');

      await page.keyboard.press(tab);

      await expect(link).toBeFocused();
      const box = (await link.boundingBox())!;
      expect([box.x, box.y]).toEqual([8, 8]);
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(await ringFaults(page)).toEqual([]);

      await page.keyboard.press('Enter');

      await expect(page.getByRole('main')).toBeFocused();
      expect(new URL(page.url()).pathname).toBe(address);
      // D-327, D-334: one blue line inside the page area. On navy it is below 3 to 1, for this frame only.
      expect(await paintedFrame(page)).toEqual(wholeFrame);
    });
  }
}

type Menu = {
  name: string;
  size: typeof phone;
  address: string;
  button: (page: Page) => Locator;
  panel: (page: Page) => Locator;
  items: string[];
  /** The item that is chosen, and the heading of its page. */
  chosen: [item: string, heading: string];
};

const menus: Menu[] = [
  {
    name: 'header menu, phone',
    size: phone,
    address: '/news',
    button: bannerMenu,
    panel: (page) => page.getByRole('banner').getByRole('navigation', { name: 'Menu' }),
    items: moreLinks,
    chosen: ['About', 'About'],
  },
  {
    name: 'header menu, tablet',
    size: tablet,
    address: '/news',
    button: bannerMenu,
    panel: (page) => page.getByRole('banner').getByRole('navigation', { name: 'Main' }),
    items: mainMenu,
    chosen: ['Contact', 'Contact'],
  },
  {
    name: 'More sheet',
    size: phone,
    address: '/news',
    button: (page) => page.getByRole('navigation', { name: 'Sections' }).getByRole('button', { name: 'More' }),
    panel: (page) => page.getByRole('navigation', { name: 'More' }),
    items: moreLinks,
    chosen: ['Give Online', 'Give'],
  },
  {
    name: 'admin menu, phone',
    size: phone,
    address: '/admin',
    button: bannerMenu,
    panel: (page) => page.getByRole('navigation', { name: 'Admin' }),
    items: [...adminItems, 'View public site', 'Sign out'],
    chosen: ['Mass Schedule', 'Mass Schedule'],
  },
];

const item = (page: Page, menu: Menu, name: string) => menu.panel(page).getByRole('link', { name, exact: true });

// Opens the page of a menu and the menu itself, with keys only.
async function openMenu(page: Page, menu: Menu) {
  await page.setViewportSize(menu.size);
  await open(page, menu.address);
  const button = menu.button(page);
  await tabTo(page, button);
  await page.keyboard.press('Enter');
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await arrived(page);
  return button;
}

async function expectClosed(page: Page, menu: Menu) {
  await expect(menu.button(page)).toHaveAttribute('aria-expanded', 'false');
  await expect(menu.panel(page)).toBeHidden();
}

for (const menu of menus) {
  // Row 2, the closed menu, and row 3: "Enter or Space on a menu button".
  test(`${menu.name}: Enter or Space opens and closes it, and focus stays on the button`, async ({ page }) => {
    await page.setViewportSize(menu.size);
    await open(page, menu.address);
    const button = menu.button(page);
    await tabTo(page, button);
    await expectClosed(page, menu);
    // A closed menu is not reached: the next stop is not in it.
    await page.keyboard.press(tab);
    expect(await page.evaluate(() => document.activeElement?.closest('[hidden]') ?? null)).toBeNull();
    await page.keyboard.press(shiftTab);

    for (const [key, state] of [
      ['Enter', 'true'],
      ['Enter', 'false'],
      ['Space', 'true'],
      ['Space', 'false'],
    ] as const) {
      await page.keyboard.press(key);

      await expect(button).toHaveAttribute('aria-expanded', state);
      await expect(button).toBeFocused();
      // The name stays, whatever the state.
      await expect(button).toHaveAccessibleName(menu.name === 'More sheet' ? 'More' : 'Menu');
      await expect(menu.panel(page)).toBeVisible({ visible: state === 'true' });
    }
  });

  // Rows 4 and 5: "Tab with a header menu open" and "Tab with the More sheet open".
  test(`${menu.name}: Tab goes from the button into the first item, then through the others`, async ({
    page,
    watch,
  }) => {
    const button = await openMenu(page, menu);
    // The menu comes after its button in reading order.
    expect(
      await button.evaluate(
        (element) =>
          (element.compareDocumentPosition(document.getElementById(element.getAttribute('aria-controls')!)!) &
            Node.DOCUMENT_POSITION_FOLLOWING) !==
          0,
      ),
      // The sheet is drawn after the whole bottom menu, the others after their button.
    ).toBe(true);
    const stops: Stop[] = [];
    for (const name of menu.items) {
      await page.keyboard.press(tab);
      await expect(item(page, menu, name)).toBeFocused();
      const stop = (await focused(page))!;
      await checkStop(page, stop, menu.name);
      stops.push(stop);
    }
    // Each row of the menu is below the one before it, or to its right.
    expect(outOfOrder(stops)).toEqual([]);
    for (const name of menu.items.slice(0, -1).toReversed()) {
      await page.keyboard.press(shiftTab);
      await expect(item(page, menu, name)).toBeFocused();
    }
    await page.keyboard.press(shiftTab);
    await expect(button).toBeFocused();
    await watch.allLoaded();
  });

  // Row 6: "Escape in an open menu".
  test(`${menu.name}: Escape closes it, and focus returns to its button`, async ({ page, watch }) => {
    const button = await openMenu(page, menu);

    for (const presses of [0, 2]) {
      if ((await button.getAttribute('aria-expanded')) === 'false') await page.keyboard.press('Enter');
      for (let time = 0; time < presses; time++) await page.keyboard.press(tab);

      await page.keyboard.press('Escape');

      await expectClosed(page, menu);
      await expect(button).toBeFocused();
    }
    await watch.allLoaded();
  });

  // Row 7: "Choosing a link".
  test(`${menu.name}: a chosen link closes it, opens the page and puts focus on its heading`, async ({
    page,
    watch,
  }) => {
    const button = await openMenu(page, menu);
    const [name, title] = menu.chosen;
    await tabTo(page, item(page, menu, name));

    await page.keyboard.press('Enter');

    await expect(heading(page, title)).toBeFocused();
    expect(await ringFaults(page)).toEqual([]);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await expectClosed(page, menu);
    // Opened again, the menu marks the page that is open.
    await button.press('Enter');
    await expect(item(page, menu, name)).toHaveAttribute('aria-current', 'page');
    await expect(menu.panel(page).locator('[aria-current]')).toHaveCount(1);
    await watch.allLoaded();
  });

  // Row 8: "Pressing outside, or tabbing out of the last item".
  test(`${menu.name}: tabbing out or pressing outside closes it, and focus is not pulled back`, async ({
    page,
    watch,
  }) => {
    const button = await openMenu(page, menu);
    await tabTo(page, item(page, menu, menu.items.at(-1)!));

    await page.keyboard.press(tab);

    await expectClosed(page, menu);
    await expect(button).not.toBeFocused();

    // Backwards out of the button too.
    await open(page, menu.address);
    await openMenu(page, menu);
    await page.keyboard.press(shiftTab);
    await expectClosed(page, menu);
    await expect(button).not.toBeFocused();

    await openMenu(page, menu);
    // At the right edge: the side panel of the admin does not reach it.
    await page.mouse.click(menu.size.width - 5, 500);
    await expectClosed(page, menu);
    await expect(button).not.toBeFocused();
    await watch.allLoaded();
  });

  // Row 10: "The window changes to another size range".
  test(`${menu.name}: another size range closes it`, async ({ page }) => {
    await openMenu(page, menu);

    await page.setViewportSize(menu.size === phone ? tablet : desktop);
    await drawn(page);
    await expect(page.locator('[aria-expanded="true"]')).toHaveCount(0);

    await page.setViewportSize(menu.size);
    await drawn(page);
    await expectClosed(page, menu);
  });
}

// Row 9: "Opening one menu". Only a phone has two, on the public site.
test('opening one menu closes the other', async ({ page }) => {
  const [header, sheet] = ['header menu, phone', 'More sheet'].map((name) => menus.find((menu) => menu.name === name)!);
  if (!header || !sheet) throw new Error('A phone has two menus.');
  await openMenu(page, header);

  // A screen reader can move the focus straight there. Tab would close the first menu on its way out.
  await sheet.button(page).focus();
  await page.keyboard.press('Enter');

  await expectClosed(page, header);
  await expect(sheet.button(page)).toHaveAttribute('aria-expanded', 'true');
  await header.button(page).focus();
  await page.keyboard.press('Enter');
  await expectClosed(page, sheet);
  await expect(header.button(page)).toHaveAttribute('aria-expanded', 'true');
});

// Row 7 for the menus that are always open.
for (const { name, size, address, menu, chosen } of [
  { name: 'the main menu', size: desktop, address: '/news', menu: 'Main', chosen: 'About' },
  { name: 'the admin sidebar', size: desktop, address: '/admin', menu: 'Admin', chosen: 'Mass Schedule' },
  { name: 'the admin strip', size: tablet, address: '/admin', menu: 'Admin', chosen: 'Users and Roles' },
]) {
  test(`${name}: a chosen link opens the page and puts focus on its heading`, async ({ page, watch }) => {
    await page.setViewportSize(size);
    await open(page, address);
    const link = page.getByRole('navigation', { name: menu }).getByRole('link', { name: chosen, exact: true });
    await tabTo(page, link);

    await page.keyboard.press('Enter');

    await expect(heading(page, chosen)).toBeFocused();
    expect(await ringFaults(page)).toEqual([]);
    await expect(link).toHaveAttribute('aria-current', 'page');
    await expect(page.getByRole('navigation', { name: menu }).locator('[aria-current]')).toHaveCount(1);
    await watch.allLoaded();
  });
}

// D-295.
test('after a link the page starts at the top with focus on its heading, and Back returns to the old place', async ({
  page,
  watch,
}) => {
  // Low enough that the home page scrolls.
  await page.setViewportSize({ width: 390, height: 500 });
  await open(page, '/');
  const link = page.getByRole('link', { name: 'Privacy' });
  await tabTo(page, link);
  const place = await page.evaluate(() => window.scrollY);
  expect(place).toBeGreaterThan(100);

  await page.keyboard.press('Enter');

  await expect(heading(page, 'Privacy')).toBeFocused();
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  expect(await ringFaults(page)).toEqual([]);

  await page.goBack();

  await expect(heading(page, parish)).toBeFocused();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(place);
  await watch.allLoaded();
});

// The header is on the page while the first page is still on its way, and works.
for (const { size, name } of [
  { size: phone, name: 'Our Lady of Mt. Carmel' },
  { size: desktop, name: 'About' },
]) {
  test(`at ${size.width} px focus on "${name}" stays when the first page arrives`, async ({ page }) => {
    await page.setViewportSize(size);
    let release!: () => void;
    const held = new Promise<void>((done) => {
      release = done;
    });
    await page.route('**/assets/NotReadyPage-*.js', async (route) => {
      await held;
      await route.continue();
    });
    await page.goto('/news');
    await expect(page.getByRole('main')).toHaveAttribute('aria-busy', 'true');
    const link = page.getByRole('banner').getByRole('link', { name, exact: true });
    await tabTo(page, link);

    release();

    await expect(heading(page, 'News')).toBeVisible();
    await drawn(page);
    await expect(link).toBeFocused();
  });
}

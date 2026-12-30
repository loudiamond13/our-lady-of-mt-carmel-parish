import '../../../index.css';

import axe from 'axe-core';
import { createMemoryRouter, Outlet } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { cdp, page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import * as c from '../../../../test/contract';
import { PublicHeader } from './PublicHeader';

const phone = [390, 844] as const;
const tablet = [834, 1000] as const;
const desktop = [1440, 900] as const;

const six = ['Mass Times', 'News', 'Bulletin Board', 'Sacraments', 'About', 'Contact'];
const addresses: Record<string, string> = {
  'Mass Times': '/mass-times',
  News: '/news',
  'Bulletin Board': '/bulletin-board',
  Sacraments: '/sacraments',
  About: '/about',
  Contact: '/contact',
  'Give Online': '/give',
};

const motion = (value: 'reduce' | 'no-preference' | '') =>
  cdp().send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value }] });

// The sizes are measured with nothing on the move.
beforeEach(() => motion('reduce'));

afterEach(async () => {
  document.documentElement.style.fontSize = '';
  await motion('');
});

function Layout() {
  return (
    <>
      <PublicHeader />
      <main>
        <button type="button">Outside</button>
        <Outlet />
      </main>
    </>
  );
}

async function open([width, height]: readonly [number, number], address = '/') {
  await page.viewport(width, height);
  const router = createMemoryRouter([{ Component: Layout, children: [{ path: '*', element: <p>The page</p> }] }], {
    initialEntries: [address],
  });
  const screen = await render(<RouterProvider router={router} />);
  await c.fontsReady();
  const header = screen.getByRole('banner');
  const element = header.element();
  // The shared mouse can rest on a link, which would change its color.
  await userEvent.unhover(element);
  const links = () => [...element.querySelectorAll('a')].filter((link) => link.checkVisibility());
  return {
    screen,
    router,
    header,
    element,
    links,
    names: () => links().map((link) => words(link)),
    link: (name: string) => {
      const found = links().find((link) => words(link) === name);
      if (!found) throw new Error(`no link ${name}`);
      return found;
    },
    button: header.getByRole('button', { name: 'Menu' }),
    main: () => screen.getByRole('main').element(),
  };
}

const words = (element: Element) => (element.textContent ?? '').replace(/\s+/g, ' ').trim();
const style = (element: Element) => getComputedStyle(element);
const box = (element: Element) => element.getBoundingClientRect();
// Where the words of a link are, without its padding.
const inner = (element: Element) => {
  const { left, right } = box(element);
  const s = style(element);
  return { left: left + parseFloat(s.paddingLeft), right: right - parseFloat(s.paddingRight) };
};
const within = (element: Element, selector: string) => {
  const found = element.querySelector(selector);
  if (!found) throw new Error(`nothing matches ${selector}`);
  return found;
};
const textStyle = (element: Element) => [style(element).fontSize, style(element).fontWeight];

test('a phone shows the name and the menu button, and no strip', async () => {
  const app = await open(phone);

  expect(app.names()).toEqual(['Our Lady of Mt. Carmel']);
  await expect.element(app.button).toBeVisible();
  expect(words(app.element)).not.toContain('[PARISH PHONE]');
  expect(words(app.element)).not.toContain('Parish office');
});

test('on a phone the menu holds Sacraments, About, Contact and Give Online', async () => {
  const app = await open(phone);

  await app.button.click();

  const menu = app.header.getByRole('navigation', { name: 'Menu' });
  await expect.element(menu).toBeVisible();
  expect(app.names()).toEqual(['Our Lady of Mt. Carmel', 'Sacraments', 'About', 'Contact', 'Give Online']);
  for (const name of app.names().slice(1)) expect(app.link(name).getAttribute('href')).toBe(addresses[name]);
  expect(app.header.getByRole('navigation').elements()).toHaveLength(1);
});

test('a tablet shows Mass Times, Give Online and the menu button', async () => {
  const app = await open(tablet);

  expect(app.names()).toEqual(['Our Lady of Mt. Carmel Parish', 'Mass Times', 'Give Online']);
  expect(app.link('Mass Times').getAttribute('href')).toBe('/mass-times');
  expect(app.link('Give Online').getAttribute('href')).toBe('/give');
  await expect.element(app.button).toBeVisible();
});

test('on a tablet the menu holds the six main links', async () => {
  const app = await open(tablet);

  await app.button.click();

  // The designed screen names it "Main".
  const menu = app.header.getByRole('navigation', { name: 'Main' });
  await expect.element(menu).toBeVisible();
  const items = [...menu.element().querySelectorAll('a')];
  expect(items.map(words)).toEqual(six);
  for (const item of items) expect(item.getAttribute('href')).toBe(addresses[words(item)]);
  expect(app.header.getByRole('navigation').elements()).toHaveLength(1);
});

test('a desktop shows the whole menu named "Main" and no menu button', async () => {
  const app = await open(desktop);

  const menu = app.header.getByRole('navigation', { name: 'Main' });
  await expect.element(menu).toBeVisible();
  const items = [...menu.element().querySelectorAll('a')];
  expect(items.map(words)).toEqual([...six, 'Give Online']);
  for (const item of items) expect(item.getAttribute('href')).toBe(addresses[words(item)]);
  expect(app.names()).toEqual(['Our Lady of Mt. Carmel Parish', ...six, 'Give Online']);
  expect(app.element.querySelector('button')).toBeNull();
  expect(app.header.getByRole('navigation').elements()).toHaveLength(1);
});

test.for([tablet, desktop])('at %i by %i the strip holds the three placeholders as plain text', async (size) => {
  const app = await open(size);

  const office = app.header.getByText('Parish office: [OFFICE HOURS]', { exact: true }).element();
  const contact = app.header.getByText('[PARISH PHONE] · [PARISH EMAIL]', { exact: true }).element();

  expect(office.closest('a')).toBeNull();
  expect(contact.closest('a')).toBeNull();
  // T-03-37: nothing that looks like a real number or address.
  expect(words(app.element)).not.toMatch(/\d|@/);
});

test('the strip has the sizes and colors of the contract', async () => {
  const app = await open(desktop);
  const office = app.header.getByText('Parish office: [OFFICE HOURS]').element();
  const strip = office.parentElement;
  if (!strip) throw new Error('no strip');

  expect(textStyle(office)).toEqual(['14px', '400']);
  expect(style(office).color).toBe('rgb(195, 208, 245)');
  expect(style(strip).padding).toBe('12px 0px');
  expect([style(strip).borderBottomWidth, style(strip).borderBottomColor]).toEqual(['1px', 'rgb(38, 58, 117)']);
  expect([style(strip).columnGap, style(strip).rowGap, style(strip).flexWrap]).toEqual(['24px', '4px', 'wrap']);
  expect(box(strip).height).toBe(46);
});

test('the header is navy and as high as designed, and it is neither fixed nor sticky', async () => {
  for (const [size, height] of [
    [phone, 72],
    [tablet, 132],
    // 46 of the strip, and a row of 44.5 with 20 above and below.
    [desktop, 130.5],
  ] as const) {
    const app = await open(size);

    expect(style(app.element).backgroundColor).toBe(c.navy);
    expect(box(app.element).height).toBe(height);
    expect(style(app.element).position).toBe('static');
    await app.screen.unmount();
  }
});

test.for([
  [phone, 20, 40],
  [tablet, 32, 44],
  [desktop, 124, 44],
  // The 1240 px column stays in the middle, with its 24 px inside.
  [[1920, 1080], 364, 44],
] as const)('at %o the content starts %i px from the edge, with a logo of %i px', async ([size, left, logo]) => {
  const app = await open(size);
  const mark = within(app.element, 'a svg');

  expect(box(app.element).width).toBe(size[0]);
  expect(box(mark).left).toBe(left);
  expect([box(mark).width, box(mark).height]).toEqual([logo, logo]);
});

test('the name beside the logo has the sizes of the contract', async () => {
  const app = await open(desktop);
  const name = app.header.getByText('Our Lady of Mt. Carmel', { exact: true }).element();
  const parish = app.header.getByText('Parish', { exact: true }).element();

  expect(textStyle(name)).toEqual(['18px', '700']);
  expect(style(name).fontFamily).toContain('Red Hat Display');
  expect(style(name).letterSpacing).toBe('normal');
  expect(textStyle(parish)).toEqual(['14px', '400']);
  expect(style(parish).color).toBe('rgb(195, 208, 245)');
  expect(box(parish).top).toBeGreaterThanOrEqual(box(name).bottom);
  expect(box(name).left - box(within(app.element, 'a svg')).right).toBe(12);
});

test('a phone shows the name in two lines without "Parish"', async () => {
  const app = await open(phone);
  const first = app.header.getByText('Our Lady of', { exact: true }).element();
  const second = app.header.getByText('Mt. Carmel', { exact: true }).element();

  expect(box(second).top).toBeGreaterThanOrEqual(box(first).bottom - 0.5);
  expect(textStyle(first)).toEqual(['17px', '700']);
  expect(style(first).fontFamily).toContain('Red Hat Display');
  expect(app.header.getByText('Parish', { exact: true }).elements()).toHaveLength(0);
  expect(box(first).left - box(within(app.element, 'a svg')).right).toBe(12);
});

test.each([
  ['phone', phone],
  ['tablet', tablet],
  ['desktop', desktop],
])('on a %s the identity link is at least 44 px high (UI-03)', async (_, size) => {
  const app = await open(size);

  expect(box(app.links().find((link) => link.getAttribute('href') === '/')!).height).toBeGreaterThanOrEqual(44);
});

test('the identity link opens the home page', async () => {
  const app = await open(desktop, '/news');

  expect(app.link('Our Lady of Mt. Carmel Parish').getAttribute('href')).toBe('/');
});

test('the desktop menu has the sizes, gaps and colors of the contract', async () => {
  const app = await open(desktop);
  const items = six.map((name) => app.link(name));
  const give = app.link('Give Online');

  for (const item of items) {
    expect(textStyle(item)).toEqual(['15px', '500']);
    expect(style(item).color).toBe(c.white);
    expect(style(item).paddingTop).toBe('11px');
    expect(box(item).height).toBeGreaterThanOrEqual(44);
    expect(box(item).width).toBeGreaterThanOrEqual(44);
  }
  for (let i = 1; i < items.length; i++) expect(inner(items[i]!).left - inner(items[i - 1]!).right).toBeCloseTo(26, 0);
  expect(box(give).left - inner(items.at(-1)!).right).toBeCloseTo(26, 0);
  expect(c.paint(give)).toEqual({ fill: c.white, text: c.navy });
  expect(textStyle(give)).toEqual(['15px', '600']);
  expect([style(give).padding, style(give).borderRadius]).toEqual(['11px 20px', '10px']);
  expect(box(give).right).toBe(1440 - 124);
});

test('the tablet row has the sizes, gaps and colors of the contract', async () => {
  const app = await open(tablet);
  const mass = app.link('Mass Times');
  const give = app.link('Give Online');
  const button = app.button.element();

  expect(textStyle(mass)).toEqual(['16px', '600']);
  expect(style(mass).padding).toBe('11px 12px');
  expect(textStyle(give)).toEqual(['16px', '600']);
  expect([style(give).padding, style(give).borderRadius]).toEqual(['11px 20px', '10px']);
  expect(box(give).left - box(mass).right).toBe(10);
  expect(box(button).left - box(give).right).toBe(10);
  expect([box(button).width, box(button).height]).toEqual([46, 46]);
  expect(box(button).right).toBe(834 - 32);
});

test('the menu button has its size, fill and icon, and shows a cross while open', async () => {
  const app = await open(phone);
  const button = app.button.element();
  const icon = () => within(button, 'svg');

  expect([box(button).width, box(button).height]).toEqual([44, 44]);
  expect([style(button).backgroundColor, style(button).borderRadius]).toEqual([c.ridgeBack, '12px']);
  expect(icon().classList.contains('lucide-menu')).toBe(true);
  expect([box(icon()).width, box(icon()).height, icon().getAttribute('stroke-width')]).toEqual([22, 22, '1.9']);
  await expect.element(app.button).toHaveAttribute('aria-expanded', 'false');

  await app.button.click();

  // The name stays. Only the state and the icon change.
  await expect.element(app.button).toHaveAttribute('aria-expanded', 'true');
  expect(lines(button)).toEqual(aCross);
  expect([box(icon()).width, icon().getAttribute('stroke-width')]).toEqual([22, '1.9']);
});

// The three lines of the icon: how far each one is turned, and how much of it shows.
const lines = (button: Element) =>
  [...button.querySelectorAll('path')].map((line) => {
    const { a, b } = new DOMMatrix(style(line).transform);
    return [Math.round((Math.atan2(b, a) * 180) / Math.PI), Number(style(line).opacity)];
  });
const threeLines = [
  [0, 1],
  [0, 1],
  [0, 1],
];
const aCross = [
  [45, 1],
  [0, 0],
  [-45, 1],
];

test.for([
  [...phone, 'Menu'],
  [...tablet, 'Main'],
] as const)('D-352: at %i by %i the menu slides open and shut, and the lines become a cross', async (row) => {
  const [width, height, name] = row;
  await motion('no-preference');
  const app = await open([width, height]);
  const button = app.button.element();
  const menu = app.element.querySelector(`nav[aria-label="${name}"]`)!;
  // Each step of the movement is set by hand, so the speed of the computer plays no part.
  const moving = () => app.element.getAnimations({ subtree: true });
  const goTo = (time: number) =>
    moving().forEach((animation) => {
      animation.pause();
      animation.currentTime = time;
    });
  const finish = () => moving().forEach((animation) => animation.finish());
  expect(lines(button)).toEqual(threeLines);

  button.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  await expect.poll(() => moving().length).toBeGreaterThan(0);
  goTo(80);
  const half = box(menu).height;
  finish();
  await expect.poll(() => moving().length).toBe(0);
  const full = box(menu).height;
  expect(half).toBeGreaterThan(10);
  expect(half).toBeLessThan(full - 1);
  expect(lines(button)).toEqual(aCross);

  button.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  await expect.poll(() => moving().length).toBeGreaterThan(0);
  goTo(80);
  expect(box(menu).height).toBeGreaterThan(1);
  expect(box(menu).height).toBeLessThan(full - 1);
  // A closing menu can no longer be used, though a part of it still shows.
  expect(menu.matches('[inert]')).toBe(true);
  finish();
  await expect.poll(() => menu.checkVisibility()).toBe(false);
  expect(lines(button)).toEqual(threeLines);
});

test('with less motion the menu and its icon change at once', async () => {
  const app = await open(phone);
  const button = app.button.element();

  await app.button.click();

  await expect.element(app.header.getByRole('navigation', { name: 'Menu' })).toBeVisible();
  expect(app.element.getAnimations({ subtree: true })).toEqual([]);
  expect(lines(button)).toEqual(aCross);
});

test('the open tablet menu pushes the page down, in three equal columns, and is not a dialog', async () => {
  const app = await open(tablet);
  const before = box(app.main()).top;

  await app.button.click();

  const menu = app.header.getByRole('navigation', { name: 'Main' }).element();
  const list = within(menu, 'ul');
  const items = [...menu.querySelectorAll('a')];
  expect(box(app.main()).top).toBeGreaterThan(before);
  expect(box(app.main()).top).toBe(box(app.element).bottom);
  expect(document.querySelector('[role="dialog"], dialog, [aria-modal]')).toBeNull();
  expect(style(list).gridTemplateColumns.split(' ')).toHaveLength(3);
  expect(new Set(items.map((item) => Math.round(box(item).width))).size).toBe(1);
  expect(box(items[1]!).left - box(items[0]!).right).toBeCloseTo(24, 0);
  expect(box(items[3]!).top).toBeGreaterThan(box(items[0]!).top);
  expect([box(list).left, box(list).right]).toEqual([32, 834 - 32]);
  expect(style(list).paddingBottom).toBe('12px');
  expect([style(list).borderBottomWidth, style(list).borderBottomColor]).toEqual(['1px', 'rgb(38, 58, 117)']);
  for (const item of items) {
    expect(textStyle(item)).toEqual(['16px', '600']);
    expect(style(item).paddingTop).toBe('14px');
    expect(style(item).color).toBe(c.white);
    const row = item.parentElement!;
    expect([style(row).borderTopWidth, style(row).borderTopColor]).toEqual(['1px', 'rgb(38, 58, 117)']);
    expect(box(row).height).toBe(53);
  }
});

test('the open phone menu has its padding and rows', async () => {
  const app = await open(phone);

  await app.button.click();

  const list = within(app.header.getByRole('navigation', { name: 'Menu' }).element(), 'ul');
  const items = [...list.querySelectorAll('a')];
  expect(box(app.main()).top).toBe(box(app.element).bottom);
  expect(box(app.element).height).toBe(72 + 4 + 4 * 49 + 16);
  expect([box(list).left, box(list).right]).toEqual([20, 370]);
  expect([style(list).paddingTop, style(list).paddingBottom]).toEqual(['4px', '16px']);
  for (const item of items) {
    expect(textStyle(item)).toEqual(['16px', '600']);
    expect(box(item).height).toBeGreaterThanOrEqual(48);
    expect(box(item).width).toBe(350);
    const row = item.parentElement!;
    expect([style(row).borderBottomWidth, style(row).borderBottomColor]).toEqual(['1px', 'rgb(38, 58, 117)']);
  }
});

test('the current page is marked, and in the desktop menu it is gold with a gold line', async () => {
  const app = await open(desktop, '/news');
  const news = app.link('News');
  const about = app.link('About');

  expect(news.getAttribute('aria-current')).toBe('page');
  expect(app.element.querySelectorAll('[aria-current]')).toHaveLength(1);
  expect(style(news).color).toBe(c.gold);
  expect([style(news).textDecorationLine, style(news).textDecorationThickness]).toEqual(['underline', '2px']);
  expect(style(news).textDecorationColor).toBe(c.gold);
  expect(style(about).color).toBe(c.white);
  expect(style(about).textDecorationLine).toBe('none');
});

// Gold words on white fail the contrast rule, so the button keeps its look.
test('the Give Online button on its own page is marked for screen readers and keeps its colors', async () => {
  const app = await open(desktop, '/give');
  const give = app.link('Give Online');

  expect(give.getAttribute('aria-current')).toBe('page');
  expect(c.paint(give)).toEqual({ fill: c.white, text: c.navy });
});

test.for([
  [phone, 'About'],
  [tablet, 'News'],
] as const)('at %o the current page is marked in the open menu, with no other look', async ([size, name]) => {
  const app = await open(size, addresses[name]);

  await app.button.click();

  const item = app.link(name);
  expect(item.getAttribute('aria-current')).toBe('page');
  expect(style(item).color).toBe(c.white);
  expect(style(item).textDecorationLine).toBe('none');
});

test.for([
  [desktop, 'News'],
  [desktop, 'Our Lady of Mt. Carmel Parish'],
  [tablet, 'Mass Times'],
] as const)('at %o the link %s turns gold under the pointer', async ([size, name]) => {
  const app = await open(size);
  const link = app.link(name);

  await userEvent.hover(link);

  await expect.poll(() => style(link).color).toBe(c.gold);
  await userEvent.unhover(app.element);
});

test('a link of the open phone menu turns gold under the pointer', async () => {
  const app = await open(phone);
  await app.button.click();
  const link = app.link('About');

  await userEvent.hover(link);

  await expect.poll(() => style(link).color).toBe(c.gold);
  await userEvent.unhover(app.element);
});

test('a link with keyboard focus has the gold ring', async () => {
  const app = await open(desktop);

  await userEvent.tab();

  const focused = document.activeElement!;
  expect(focused).toBe(app.link('Our Lady of Mt. Carmel Parish'));
  expect([style(focused).outlineStyle, style(focused).outlineColor]).toEqual(['solid', c.gold]);
});

test.for([phone, tablet])(
  'at %i by %i Tab goes from the button into the menu, and tabbing out closes it',
  async (s) => {
    const app = await open(s);
    await app.button.click();
    const items = [...app.header.getByRole('navigation').element().querySelectorAll('a')];

    app.button.element().focus();
    await userEvent.tab();
    expect(document.activeElement).toBe(items[0]);
    for (let i = 1; i < items.length; i++) await userEvent.tab();
    expect(document.activeElement).toBe(items.at(-1));
    await userEvent.tab();

    await expect.element(app.button).toHaveAttribute('aria-expanded', 'false');
  },
);

test('Escape closes the menu and focus returns to the button', async () => {
  const app = await open(tablet);
  await app.button.click();
  await userEvent.tab();

  await userEvent.keyboard('{Escape}');

  await expect.element(app.button).toHaveAttribute('aria-expanded', 'false');
  await expect.element(app.button).toHaveFocus();
  expect(app.header.getByRole('navigation').elements()).toHaveLength(0);
});

test('choosing a link closes the menu and opens its page', async () => {
  const app = await open(phone);
  await app.button.click();

  await app.header.getByRole('link', { name: 'About' }).click();

  await expect.element(app.button).toHaveAttribute('aria-expanded', 'false');
  expect(app.router.state.location.pathname).toBe('/about');
});

test('pressing outside closes the menu', async () => {
  const app = await open(tablet);
  await app.button.click();

  await app.screen.getByRole('button', { name: 'Outside' }).click();

  await expect.element(app.button).toHaveAttribute('aria-expanded', 'false');
});

test('another screen range closes the menu', async () => {
  const app = await open(phone);
  await app.button.click();

  await page.viewport(...tablet);

  await expect.element(app.button).toHaveAttribute('aria-expanded', 'false');
  expect(app.header.getByRole('navigation').elements()).toHaveLength(0);
});

// D-271: the menu never runs off a very low screen.
test.for([
  [600, 240, 'Menu'],
  [844, 240, 'Main'],
] as const)('at %i by %i the open menu scrolls inside itself', async ([width, height, name]) => {
  const app = await open([width, height]);

  await app.button.click();

  const menu = app.header.getByRole('navigation', { name }).element();
  expect(style(menu).overflowY).toBe('auto');
  expect(box(menu).bottom).toBeLessThanOrEqual(height);
  expect(menu.scrollHeight).toBeGreaterThan(menu.clientHeight);
  const last = [...menu.querySelectorAll('a')].at(-1)!;
  last.focus();
  expect(box(last).bottom).toBeLessThanOrEqual(height);
  expect(box(last).bottom).toBeLessThanOrEqual(box(menu).bottom);
});

test('a low screen changes nothing that shows while the menu fits', async () => {
  const app = await open([844, 390]);

  await app.button.click();

  const menu = app.header.getByRole('navigation', { name: 'Main' }).element();
  const first = within(menu, 'a');
  expect(box(first.parentElement!).top).toBe(132);
  expect([box(first).left, box(app.element).height]).toEqual([32, 132 + 2 * 53 + 12 + 1]);
  expect(menu.scrollHeight).toBe(menu.clientHeight);
});

test.for([320, 390, 768, 834, 1280])(
  'at %i px with text at 200%% nothing runs off the screen or is cut off',
  async (width) => {
    const app = await open([width, 900]);
    document.documentElement.style.fontSize = '200%';
    if (width < 1280) await app.button.click();

    const past = [...app.element.querySelectorAll('*')].filter(
      (element) => element.checkVisibility() && box(element).right > width + 0.5,
    );
    expect(past.map((element) => `${element.tagName} ${words(element)}`)).toEqual([]);
    const cut = app
      .links()
      .filter(
        (link) => link.scrollWidth > Math.ceil(box(link).width) || box(link).bottom > box(app.element).bottom + 0.5,
      );
    expect(cut.map(words)).toEqual([]);
  },
);

test.for([phone, tablet, desktop])('at %i by %i axe finds nothing, with the menu open', async (size) => {
  const app = await open(size);
  if (size[0] < 1280) await app.button.click();

  const { violations } = await axe.run(app.element);

  expect(violations.map((violation) => violation.id)).toEqual([]);
});

// The width of the letters differs a little between machines. At 200% "Sacraments" only just fits its column.
test('at 768 px a word that is wider than its column makes the column wider', async () => {
  const app = await open([768, 900]);
  document.documentElement.style.fontSize = '210%';
  await app.button.click();

  const menu = app.header.getByRole('navigation', { name: 'Main' }).element();
  const wide = [...menu.querySelectorAll('a')].filter((link) => link.scrollWidth > Math.ceil(box(link).width));
  expect(wide.map(words)).toEqual([]);
  expect(menu.scrollWidth).toBe(menu.clientWidth);
});

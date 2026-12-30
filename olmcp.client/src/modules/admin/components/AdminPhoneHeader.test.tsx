import '../../../index.css';

import axe from 'axe-core';
import { createMemoryRouter, Outlet } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import * as c from '../../../../test/contract';
import { highContrast, systemColor } from '../../../../test/highContrast';
import { aCross, byHand, keepsDisplay, lines, motion, threeLines } from '../../../../test/menuMovement';
import { AdminPhoneHeader } from './AdminPhoneHeader';

const items = [
  ['Dashboard', '/admin'],
  ['Parish Information', '/admin/parish-information'],
  ['Pages and Links', '/admin/pages-and-links'],
  ['Mass Schedule', '/admin/mass-schedule'],
  ['News and Bulletin Board', '/admin/news-and-bulletin-board'],
  ['Weekly Bulletins (PDF)', '/admin/weekly-bulletins'],
  ['Users and Roles', '/admin/users-and-roles'],
  ['View public site', '/'],
  ['Sign out', '/sign-out'],
] as const;

// The places are measured with nothing on the move.
beforeEach(() => motion('reduce'));

afterEach(async () => {
  window.scrollTo(0, 0);
  document.documentElement.style.fontSize = '';
  await motion('');
});

const found = async () => (await axe.run(document.body)).violations.map((violation) => violation.id);

function Layout() {
  return (
    <div className="surface-admin">
      <AdminPhoneHeader />
      <main>
        <button type="button">Outside</button>
        <Outlet />
      </main>
    </div>
  );
}

async function open(height = 844, address = '/admin', width = 390) {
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
  const button = header.getByRole('button', { name: 'Menu' });
  return {
    screen,
    router,
    header,
    element,
    button,
    menu: () => element.querySelector('nav')!,
    links: () => [...element.querySelectorAll('a')],
    link: (name: string) => screen.getByRole('link', { name, exact: true }),
    dark: () => element.querySelector('[data-dark]')!,
    outside: screen.getByRole('button', { name: 'Outside' }),
  };
}

const style = (element: Element) => getComputedStyle(element);
const box = (element: Element) => element.getBoundingClientRect();
const within = (element: Element) => box(element.querySelector('svg')!);
const words = (element: Element) => (element.textContent ?? '').replace(/\s+/g, ' ').trim();

test('the header is navy, with the mark, the name and a 44 px menu button in one row', async () => {
  const app = await open();
  const mark = app.element.querySelector('svg')!;
  const name = app.screen.getByText('OLMC Admin', { exact: true }).first().element();
  const site = app.screen.getByText('Parish website', { exact: true }).first().element();
  const button = app.button.element();

  expect(style(app.element).backgroundColor).toBe(c.navy);
  expect(style(app.element).padding).toBe('14px 20px 0px');
  expect(style(app.element).position).toBe('static');
  expect([box(mark).width, box(mark).height]).toEqual([40, 40]);
  expect(style(mark.querySelector('circle')!).stroke).toBe(c.white);
  expect(style(mark.querySelector('line')!).stroke).toBe(c.gold);
  expect([style(name).fontSize, style(name).fontWeight, style(name).color]).toEqual(['18px', '700', c.white]);
  expect([style(site).fontSize, style(site).color]).toEqual(['14px', c.onNavySmall]);
  expect([box(button).width, box(button).height]).toEqual([44, 44]);
  expect(box(button).right).toBe(370);
  // Closed, the header is its padding and the row.
  expect(box(app.element).height).toBe(58);
  expect(app.element.querySelector('h1')).toBeNull();
});

// The contract: with text at 200% nothing is cut off, words wrap and rows grow.
test('on a narrow phone with text at 200% the name wraps beside the button, which covers none of it', async () => {
  document.documentElement.style.fontSize = '200%';
  const app = await open(640, '/admin', 320);
  const button = box(app.button.element());
  const names = ['OLMC Admin', 'Parish website'].map((text) =>
    app.screen.getByText(text, { exact: true }).first().element(),
  );

  expect(names.flatMap((line) => c.wordsOutside(line))).toEqual([]);
  // No word is split: each stands on one line. The mark is a picture and keeps its 40 px.
  for (const line of names) {
    for (const word of line.textContent.matchAll(/\S+/g)) {
      const range = document.createRange();
      range.setStart(line.firstChild!, word.index);
      range.setEnd(line.firstChild!, word.index + word[0].length);
      expect([word[0], range.getClientRects().length]).toEqual([word[0], 1]);
    }
  }
  expect(box(app.element.querySelector('svg')!).width).toBe(40);
  for (const line of names) expect(box(line).right).toBeLessThanOrEqual(button.left);
  expect(button.right).toBeLessThanOrEqual(300);
  // The spaces at the sides stay as they are, so that the words get the room.
  expect([style(app.element).paddingLeft, style(app.element).paddingRight]).toEqual(['20px', '20px']);
  expect(style(app.element.querySelector('div')!).columnGap).toBe('12px');
  expect(style(names[0]!.parentElement!.parentElement!).columnGap).toBe('12px');
});

test('the menu is closed at first: no item is shown or reached by Tab', async () => {
  const app = await open();

  await expect.element(app.button).toHaveAttribute('aria-expanded', 'false');
  expect(app.button.element().getAttribute('aria-controls')).toBe(app.menu().id);
  expect(app.menu().checkVisibility()).toBe(false);
  await userEvent.tab();
  await expect.element(app.button).toHaveFocus();
  await userEvent.tab();
  await expect.element(app.outside).toHaveFocus();
});

test('the open menu is inside the header, named "Admin", with all nine items in order', async () => {
  const app = await open();

  await app.button.click();

  await expect.element(app.button).toHaveAttribute('aria-expanded', 'true');
  await expect.element(app.header.getByRole('navigation', { name: 'Admin' })).toBeVisible();
  expect(app.links().map((link) => [words(link), link.getAttribute('href')])).toEqual(items);
  expect(app.element.contains(app.menu())).toBe(true);
});

test('D-354: the open menu is a white panel at the left, and the page behind it is dark', async () => {
  const app = await open();
  const before = box(app.element).height;
  await app.button.click();
  const menu = app.menu();

  expect([box(menu).left, box(menu).top, box(menu).width, box(menu).height]).toEqual([0, 0, 280, 844]);
  expect(style(menu).backgroundColor).toBe(c.white);
  expect([box(app.dark()).width, box(app.dark()).height]).toEqual([390, 844]);
  // The page stays where it is, and stands still behind the panel.
  expect(box(app.element).height).toBe(before);
  expect(style(document.documentElement).overflowY).toBe('hidden');

  await app.button.click();
  expect(app.dark().checkVisibility()).toBe(false);
  expect(style(document.documentElement).overflowY).toBe('visible');
});

test('each item has its icon and the look of the sidebar, and the current page is pale blue', async () => {
  const app = await open(844, '/admin');
  await app.button.click();
  await userEvent.unhover(app.button);
  const [dashboard, parish] = app.links();

  for (const link of app.links()) {
    expect(box(link).height).toBeGreaterThanOrEqual(46);
    expect([within(link).width, within(link).height]).toEqual([20, 20]);
  }
  expect([style(parish!).fontSize, style(parish!).fontWeight]).toEqual(['15px', '500']);
  expect(style(parish!).backgroundColor).toBe('rgba(0, 0, 0, 0)');
  expect(dashboard!.getAttribute('aria-current')).toBe('page');
  expect(parish!.getAttribute('aria-current')).toBeNull();
  expect([style(dashboard!).backgroundColor, style(dashboard!).fontWeight]).toEqual(['rgb(228, 236, 255)', '600']);
});

test.for(['100%', '200%'])('with text at $0 the button stays above the dark area, clear of the panel', async (text) => {
  document.documentElement.style.fontSize = text;
  for (const width of [320, 390, 767]) {
    const app = await open(700, '/admin', width);
    await app.button.click();
    const button = app.button.element();
    const { left, top, width: wide, height } = box(button);

    // It does not grow with the text (D-380).
    expect([wide, height]).toEqual([44, 44]);

    expect(box(app.menu()).right).toBeLessThanOrEqual(left - 12);
    expect(button.contains(document.elementFromPoint(left + wide / 2, top + height / 2))).toBe(true);
    expect(lines(button)).toEqual(aCross);
    await app.button.click();
    await expect.element(app.button).toHaveAttribute('aria-expanded', 'false');
    expect(lines(button)).toEqual(threeLines);
    await app.screen.unmount();
  }
});

test('with text at 200% on a narrow phone no word of the panel is cut off', async () => {
  document.documentElement.style.fontSize = '200%';
  const app = await open(640, '/admin', 320);
  await app.button.click();

  expect(app.links().flatMap((link) => c.wordsOutside(link))).toEqual([]);
  expect(app.menu().scrollWidth).toBeLessThanOrEqual(app.menu().clientWidth);
  // The mark keeps its 40 px (D-341), so the name beside it has room.
  expect(box(app.menu().querySelector('svg')!).width).toBe(40);
  const names = [...app.menu().querySelectorAll('p')];
  expect(names.map(words)).toEqual(['OLMC Admin', 'Parish website']);
  // No word is split.
  for (const part of [...names, ...app.links()]) {
    const text = [...part.childNodes].find((node) => node.nodeType === Node.TEXT_NODE)!;
    for (const word of text.textContent!.matchAll(/\S+/g)) {
      const range = document.createRange();
      range.setStart(text, word.index);
      range.setEnd(text, word.index + word[0].length);
      expect([word[0], range.getClientRects().length]).toEqual([word[0], 1]);
    }
  }
});

test('the panel slides in from the left and out again', async () => {
  await motion('no-preference');
  const app = await open();
  const menu = app.menu();
  const { press, goTo, finish } = byHand(app.element, app.button.element());
  const halfWay = () => {
    goTo(80);
    expect(box(menu).left).toBeLessThan(-1);
    expect(box(menu).left).toBeGreaterThan(-279);
    expect(Number(style(app.dark()).opacity)).toBeGreaterThan(0);
    expect(Number(style(app.dark()).opacity)).toBeLessThan(1);
  };

  press();
  expect(keepsDisplay(menu)).toBe(false);
  expect(box(menu).left).toBe(-280);
  halfWay();
  await finish();
  expect(box(menu).left).toBe(0);

  press();
  expect(keepsDisplay(menu)).toBe(true);
  halfWay();
  // A closing menu can no longer be used, though a part of it still shows.
  expect(menu.matches('[inert]')).toBe(true);
  await finish();
  expect([menu.checkVisibility(), app.dark().checkVisibility()]).toEqual([false, false]);
});

test('in high contrast the panel has an edge (D-381)', async () => {
  const app = await open();
  await app.button.click();
  expect(style(app.menu()).borderRightWidth).toBe('0px');

  await highContrast(true);

  expect(style(app.menu()).borderRightWidth).toBe('1px');
  expect(style(app.menu()).borderRightColor).not.toBe(systemColor('Canvas'));
});

test('with less motion the panel is there at once', async () => {
  const app = await open();

  await app.button.click();

  await expect.element(app.button).toHaveAttribute('aria-expanded', 'true');
  expect(app.element.getAnimations({ subtree: true })).toEqual([]);
  expect(box(app.menu()).left).toBe(0);
});

test('by keyboard: it opens with focus kept, Tab goes into it, and Escape returns to the button', async () => {
  const app = await open();

  await userEvent.tab();
  await userEvent.keyboard('{Enter}');
  await expect.element(app.button).toHaveFocus();
  await expect.element(app.button).toHaveAttribute('aria-expanded', 'true');
  await userEvent.tab();
  await expect.element(app.link('Dashboard')).toHaveFocus();
  // The ring on white is blue.
  expect(style(app.link('Dashboard').element()).outlineColor).toBe('rgb(36, 70, 224)');

  await userEvent.keyboard('{Escape}');

  await expect.element(app.button).toHaveFocus();
  await expect.element(app.button).toHaveAttribute('aria-expanded', 'false');
});

test('tabbing out of the last item closes it', async () => {
  const app = await open();
  await app.button.click();
  app.link('Sign out').element().focus();

  await userEvent.tab();

  await expect.element(app.button).toHaveAttribute('aria-expanded', 'false');
});

test('a press on the dark area closes it', async () => {
  const app = await open();
  await app.button.click();

  // The right edge, below the button: the panel does not reach it.
  await userEvent.click(app.dark(), { position: { x: 380, y: 400 } });

  await expect.element(app.button).toHaveAttribute('aria-expanded', 'false');
});

for (const [name, address] of [items[0], items[7], items[8]]) {
  test(`choosing "${name}" closes the menu and opens ${address}`, async () => {
    const app = await open();
    await app.button.click();

    await app.link(name).click();

    await expect.element(app.button).toHaveAttribute('aria-expanded', 'false');
    await expect.poll(() => app.router.state.location.pathname).toBe(address);
  });
}

// D-326. The header stays while the page changes under it.
test('Back closes the open menu', async () => {
  const app = await open();
  await app.router.navigate('/admin/mass-schedule');
  await app.button.click();
  await expect.element(app.button).toHaveAttribute('aria-expanded', 'true');

  await app.router.navigate(-1);

  await expect.element(app.button).toHaveAttribute('aria-expanded', 'false');
  expect(app.menu().checkVisibility()).toBe(false);
});

test('on a very low screen the open menu scrolls inside itself and stays on the screen', async () => {
  const app = await open(400);
  await app.button.click();
  const menu = app.menu();

  expect(style(menu).overflowY).toBe('auto');
  expect(box(menu).bottom).toBeLessThanOrEqual(400);
  expect(menu.scrollHeight).toBeGreaterThan(menu.clientHeight);
  for (const link of app.links()) {
    link.focus();
    expect(box(link).top).toBeGreaterThanOrEqual(box(menu).top);
    expect(box(link).bottom).toBeLessThanOrEqual(400);
  }
});

test('axe finds nothing, closed and open', async () => {
  const app = await open();
  expect(await found()).toEqual([]);
  await app.button.click();
  expect(await found()).toEqual([]);
});

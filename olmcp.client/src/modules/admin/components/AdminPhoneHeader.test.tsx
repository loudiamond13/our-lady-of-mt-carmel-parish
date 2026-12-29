import '../../../index.css';

import axe from 'axe-core';
import { createMemoryRouter, Outlet } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { afterEach, expect, test } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import * as c from '../../../../test/contract';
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

afterEach(() => {
  window.scrollTo(0, 0);
  document.documentElement.style.fontSize = '';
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
    outside: screen.getByRole('button', { name: 'Outside' }),
  };
}

const style = (element: Element) => getComputedStyle(element);
const box = (element: Element) => element.getBoundingClientRect();
const words = (element: Element) => (element.textContent ?? '').replace(/\s+/g, ' ').trim();

test('the header is navy, with the mark, the name and a 44 px menu button in one row', async () => {
  const app = await open();
  const mark = app.element.querySelector('svg')!;
  const name = app.screen.getByText('OLMC Admin', { exact: true }).element();
  const site = app.screen.getByText('Parish website', { exact: true }).element();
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
  const lines = ['OLMC Admin', 'Parish website'].map((text) => app.screen.getByText(text, { exact: true }).element());

  expect(lines.flatMap((line) => c.wordsOutside(line))).toEqual([]);
  // No word is split: each stands on one line. The mark is a picture and keeps its 40 px.
  for (const line of lines) {
    for (const word of line.textContent.matchAll(/\S+/g)) {
      const range = document.createRange();
      range.setStart(line.firstChild!, word.index);
      range.setEnd(line.firstChild!, word.index + word[0].length);
      expect([word[0], range.getClientRects().length]).toEqual([word[0], 1]);
    }
  }
  expect(box(app.element.querySelector('svg')!).width).toBe(40);
  for (const line of lines) expect(box(line).right).toBeLessThanOrEqual(button.left);
  expect(button.right).toBeLessThanOrEqual(300);
  // The spaces at the sides stay as they are, so that the words get the room.
  expect([style(app.element).paddingLeft, style(app.element).paddingRight]).toEqual(['20px', '20px']);
  expect(style(app.element.querySelector('div')!).columnGap).toBe('12px');
  expect(style(lines[0]!.parentElement!.parentElement!).columnGap).toBe('12px');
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

test('a row is at least 46 px of white 16 px text over a line, 10 px below the row of the header', async () => {
  const app = await open();
  await app.button.click();
  await userEvent.unhover(app.button);
  const [first] = app.links();
  const row = first!.parentElement!;

  expect(style(app.menu()).paddingTop).toBe('10px');
  expect(box(app.menu()).top).toBe(58);
  expect(box(first!).height).toBe(46);
  expect([style(first!).fontSize, style(first!).fontWeight, style(first!).color]).toEqual(['16px', '600', c.white]);
  expect([style(row).borderBottomWidth, style(row).borderBottomColor]).toEqual(['1px', 'rgb(38, 58, 117)']);
  expect(first!.querySelector('svg')).toBeNull();
});

test('an item turns gold on hover, and only screen readers are told which page is open', async () => {
  const app = await open(844, '/admin');
  await app.button.click();
  const dashboard = app.link('Dashboard');
  const parish = app.link('Parish Information');

  await userEvent.unhover(app.button);
  await expect.element(dashboard).toHaveAttribute('aria-current', 'page');
  await expect.element(parish).not.toHaveAttribute('aria-current');
  expect(c.paint(dashboard.element())).toEqual(c.paint(parish.element()));
  await userEvent.hover(parish);
  expect(style(parish.element()).color).toBe(c.gold);
  await userEvent.unhover(parish);
});

test('the button shows a cross while open, keeps its name, and closes the menu again', async () => {
  const app = await open();
  const icon = () => app.button.element().querySelector('svg')!;

  expect([icon().getAttribute('width'), icon().getAttribute('stroke-width')]).toEqual(['22', '1.9']);
  expect(icon().classList.contains('lucide-menu')).toBe(true);

  await app.button.click();
  expect(icon().classList.contains('lucide-x')).toBe(true);
  await app.button.click();
  await expect.element(app.button).toHaveAttribute('aria-expanded', 'false');
});

test('by keyboard: it opens with focus kept, Tab goes into it, and Escape returns to the button', async () => {
  const app = await open();

  await userEvent.tab();
  await userEvent.keyboard('{Enter}');
  await expect.element(app.button).toHaveFocus();
  await expect.element(app.button).toHaveAttribute('aria-expanded', 'true');
  await userEvent.tab();
  await expect.element(app.link('Dashboard')).toHaveFocus();
  // The ring of the navy header is gold.
  expect(style(app.link('Dashboard').element()).outlineColor).toBe(c.gold);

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

test('a press outside closes it', async () => {
  const app = await open();
  await app.button.click();

  await app.outside.click();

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

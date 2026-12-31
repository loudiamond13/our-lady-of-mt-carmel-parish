import '../../../index.css';

import axe from 'axe-core';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { afterEach, expect, test } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import * as c from '../../../../test/contract';
import { PublicFooter } from './PublicFooter';

const phone = [390, 844] as const;
const tablet = [834, 1000] as const;
const desktop = [1440, 900] as const;

const links = [
  ['Mass Intentions', '/mass-intentions'],
  ['Privacy', '/privacy'],
  ['Staff sign in', '/staff-sign-in'],
] as const;

afterEach(() => {
  document.documentElement.style.fontSize = '';
});

const style = (element: Element) => getComputedStyle(element);
const box = (element: Element) => element.getBoundingClientRect();
const words = (element: Element) => (element.textContent ?? '').replace(/\s+/g, ' ').trim();

async function open([width, height]: readonly [number, number], { address = '/', now }: Options = {}) {
  await page.viewport(width, height);
  const router = createMemoryRouter([{ path: '*', element: <PublicFooter now={now} /> }], {
    initialEntries: [address],
  });
  const screen = await render(<RouterProvider router={router} />);
  await c.fontsReady();
  const footer = screen.getByRole('contentinfo').element();
  // The shared mouse can rest on a link, which would change its color.
  await userEvent.unhover(footer);
  return {
    screen,
    footer,
    list: screen.getByRole('list', { name: 'Footer' }),
    items: () => [...footer.querySelectorAll('a')],
    year: () => words(footer.querySelector('p')!),
  };
}

type Options = { address?: string; now?: () => Date };

test.for([
  // 31 December, the last second before midnight in the Philippines, then half an hour after it.
  ['2026-12-31T15:59:59Z', '2026'],
  ['2026-12-31T16:30:00Z', '2027'],
] as const)('at %s the year is %s, as in the Philippines', async ([moment, year]) => {
  const app = await open(desktop, { now: () => new Date(moment) });

  expect(app.year()).toBe(`© ${year} Our Lady of Mt. Carmel Parish`);
});

test('without a stand-in the year is that of the present moment', async () => {
  const app = await open(desktop);
  const year = new Intl.DateTimeFormat('en', { timeZone: 'Asia/Manila', year: 'numeric' }).format(new Date());

  expect(app.year()).toBe(`© ${year} Our Lady of Mt. Carmel Parish`);
});

test('the list named "Footer" holds the three links in their order, each with its address', async () => {
  const app = await open(desktop);

  await expect.element(app.list).toBeVisible();
  const found = [...app.list.element().querySelectorAll('a')];
  expect(found.map((link) => [words(link), link.getAttribute('href')])).toEqual(links);
  expect(app.items()).toHaveLength(3);
});

test.for([phone, tablet, desktop])('at %i by %i the links are white, underlined and 44 px high', async (size) => {
  const app = await open(size);

  for (const link of app.items()) {
    expect(style(link).color).toBe(c.white);
    expect(style(link).textDecorationLine).toBe('underline');
    expect([style(link).fontSize, style(link).fontWeight, style(link).paddingTop]).toEqual(['15px', '400', '10px']);
    expect(box(link).height).toBeGreaterThanOrEqual(44);
    expect(box(link).width).toBeGreaterThanOrEqual(44);
  }
});

test('the footer is navy to both edges, with its words in the color of text on navy', async () => {
  const app = await open([1920, 1080]);
  const line = app.footer.querySelector('p')!;

  expect(style(app.footer).backgroundColor).toBe(c.navy);
  expect(box(app.footer).width).toBe(1920);
  expect(style(line).color).toBe(c.onNavy);
  expect(style(line).fontSize).toBe('15px');
  // The 1240 px column stays in the middle, with its 24 px inside.
  expect(box(line).left).toBe(364);
  expect(box(app.items().at(-1)!).right).toBe(1920 - 364);
});

test.for([
  [desktop, 124, 28],
  [tablet, 32, 24],
  [phone, 20, 24],
] as const)('at %o the footer keeps %i px at the sides and %i px above and below', async ([size, side, ends]) => {
  const app = await open(size);
  const line = app.footer.querySelector('p')!;
  const [first] = app.items();
  const last = app.items().at(-1)!;

  expect(box(line).left).toBe(side);
  expect(box(app.footer).bottom - box(last).bottom).toBe(ends);
  expect(Math.min(box(line).top, box(first!).top) - box(app.footer).top).toBeGreaterThanOrEqual(ends);
});

test('on a desktop the year stands left and the links right, 28 px apart', async () => {
  const app = await open(desktop);
  const [first, second, third] = app.items();
  const line = app.footer.querySelector('p')!;

  expect(box(app.footer).height).toBe(28 + 44 + 28);
  expect(box(third!).right).toBe(1440 - 124);
  expect(box(second!).left - box(first!).right).toBe(28);
  expect(box(third!).left - box(second!).right).toBe(28);
  expect(box(line).right).toBeLessThan(box(first!).left);
});

test('on a phone the links wrap below the year, 8 px apart', async () => {
  const app = await open(phone);
  const line = app.footer.querySelector('p')!;
  const [first] = app.items();

  expect(box(first!).left).toBe(20);
  expect(box(first!).top - box(line).bottom).toBe(8);
});

test('the current page is marked, and a link turns gold under the pointer', async () => {
  const app = await open(desktop, { address: '/privacy' });
  const [, privacy, staff] = app.items();

  expect(privacy!.getAttribute('aria-current')).toBe('page');
  expect(app.footer.querySelectorAll('[aria-current]')).toHaveLength(1);

  await userEvent.hover(staff!);

  await expect.poll(() => style(staff!).color).toBe(c.gold);
  await userEvent.unhover(app.footer);
});

test('a link with keyboard focus has the gold ring', async () => {
  const app = await open(desktop);

  await userEvent.tab();

  expect(document.activeElement).toBe(app.items()[0]);
  expect(style(app.items()[0]!).outlineColor).toBe(c.gold);
});

test.for([320, 768, 1280])('at %i px with text at 200%% nothing runs off the screen', async (width) => {
  const app = await open([width, 900]);
  document.documentElement.style.fontSize = '200%';

  const past = [...app.footer.querySelectorAll('*')].filter((element) => box(element).right > width + 0.5);

  expect(past.map(words)).toEqual([]);
  expect(app.items().filter((link) => link.scrollWidth > Math.ceil(box(link).width))).toEqual([]);
});

test('axe finds nothing', async () => {
  const app = await open(desktop);

  const { violations } = await axe.run(app.footer);

  expect(violations.map((violation) => violation.id)).toEqual([]);
});

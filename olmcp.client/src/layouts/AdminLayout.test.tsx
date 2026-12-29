import '../index.css';

import axe from 'axe-core';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { expect, test } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import DashboardPage from '@/modules/admin/pages/DashboardPage';

import * as c from '../../test/contract';
import AdminLayout from './AdminLayout';

const desktop = [1440, 900] as const;
const tablet = [834, 1000] as const;
const phone = [390, 844] as const;

async function open([width, height]: readonly [number, number]) {
  await page.viewport(width, height);
  const router = createMemoryRouter([{ Component: AdminLayout, children: [{ path: '*', Component: DashboardPage }] }], {
    initialEntries: ['/admin'],
  });
  const screen = await render(<RouterProvider router={router} />);
  await c.fontsReady();
  const main = screen.getByRole('main').element();
  return { screen, router, main };
}

const style = (element: Element) => getComputedStyle(element);
const box = (element: Element) => element.getBoundingClientRect();

test.for([
  [tablet, 96, '28px 28px 32px'],
  [desktop, 280, '32px 37.44px 40px'],
  [[1280, 800] as const, 280, '32px 33.28px 40px'],
  [[1920, 1080] as const, 280, '32px 40px 40px'],
] as const)(
  'at %j the menu keeps its width at the left, and the work area takes the rest',
  async ([size, width, padding]) => {
    const { screen, main } = await open(size);
    const bar = screen.getByRole('banner').element();

    expect([box(bar).left, box(bar).width]).toEqual([0, width]);
    expect([box(main).left, box(main).width]).toEqual([width, size[0] - width]);
    expect(style(main).padding).toBe(padding);
    expect(main.parentElement && style(main.parentElement).backgroundColor).toBe(c.pageAdmin);
    expect(box(main.parentElement!).height).toBe(size[1]);
  },
);

for (const size of [tablet, desktop]) {
  test(`at ${size[0]} px the skip link is the first Tab stop, with a blue ring, and moves focus to the main area`, async () => {
    const { screen, main } = await open(size);
    const skip = screen.getByRole('link', { name: 'Skip to main content' });

    await userEvent.tab();
    await expect.element(skip).toHaveFocus();
    // It lies on the white sidebar.
    expect(style(skip.element()).outlineColor).toBe(c.primary);
    await userEvent.keyboard('{Enter}');

    await expect.element(screen.getByRole('main')).toHaveFocus();
    expect(main.getAttribute('tabindex')).toBe('-1');
  });

  test(`at ${size[0]} px there is one menu, one top heading in the main area, and axe finds nothing`, async () => {
    const { screen, main } = await open(size);

    expect(screen.getByRole('navigation', { name: 'Admin' }).elements()).toHaveLength(1);
    expect(document.querySelectorAll('h1')).toHaveLength(1);
    expect(main.querySelector('h1')?.textContent).toBe('Dashboard');
    const { violations } = await axe.run(document.body);
    expect(violations.map((violation) => violation.id)).toEqual([]);
  });
}

// The contract: the focus ring stands 2 px off in the admin portal, also where the public site uses 3.
test('the focus ring keeps the narrow offset of the admin portal', async () => {
  const { screen } = await open(desktop);
  const link = screen.getByRole('link', { name: 'Parish Information' }).element();

  await userEvent.tab();
  await userEvent.tab();

  expect(style(link).getPropertyValue('--focus-offset')).toBe('2px');
});

// One heading element for all ranges, also with the menu open.
test.for([phone, tablet, desktop])('at %j there is one top heading', async (size) => {
  const { main } = await open(size);

  expect(document.querySelectorAll('h1')).toHaveLength(1);
  expect(main.querySelector('h1')?.textContent).toBe('Dashboard');
});

test('on a phone the header, then the heading on the same navy, then the page, and no bottom menu', async () => {
  const { screen, main } = await open(phone);
  const header = screen.getByRole('banner').element();
  const heading = screen.getByRole('heading', { level: 1 }).element();
  const band = heading.parentElement!;

  expect([box(header).width, box(main).width]).toEqual([390, 390]);
  expect(box(band).top).toBe(box(header).bottom);
  expect([style(header).backgroundColor, style(band).backgroundColor]).toEqual([c.navy, c.navy]);
  // 26 px below the row of the header, and 34 px of white.
  expect(box(heading).top - box(header).bottom).toBe(26);
  expect([style(heading).color, style(heading).fontSize]).toEqual([c.white, '34px']);
  expect(header.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(screen.getByRole('navigation').elements()).toHaveLength(0);
  expect(box(main).bottom).toBe(844);
});

test('on a phone the skip link is first, with a gold ring over the navy header', async () => {
  const { screen } = await open(phone);
  const skip = screen.getByRole('link', { name: 'Skip to main content' });

  await userEvent.tab();
  await expect.element(skip).toHaveFocus();
  expect(style(skip.element()).outlineColor).toBe(c.gold);
  await userEvent.keyboard('{Enter}');

  await expect.element(screen.getByRole('main')).toHaveFocus();
});

test('on a phone the header scrolls away, and axe finds nothing', async () => {
  const { screen, main } = await open(phone);
  const header = screen.getByRole('banner').element();

  const { violations } = await axe.run(document.body);
  expect(violations.map((violation) => violation.id)).toEqual([]);
  const tall = document.createElement('div');
  tall.className = 'h-500';
  main.append(tall);
  window.scrollTo(0, 300);

  expect(box(header).top).toBe(-300);
  tall.remove();
  window.scrollTo(0, 0);
});

test('when the window grows past 768 px the menu closes, and the same heading moves to the work area', async () => {
  const { screen } = await open(phone);
  const button = screen.getByRole('button', { name: 'Menu' });
  await button.click();
  await expect.element(screen.getByRole('navigation', { name: 'Admin' })).toBeVisible();
  const heading = screen.getByRole('heading', { level: 1 }).element();

  await page.viewport(...tablet);

  await expect.element(button).not.toBeInTheDocument();
  await expect.poll(() => box(screen.getByRole('banner').element()).width).toBe(96);
  expect(screen.getByRole('heading', { level: 1 }).element()).toBe(heading);
  expect(document.querySelectorAll('h1')).toHaveLength(1);
  expect(getComputedStyle(heading).color).toBe(c.ink);

  await page.viewport(...phone);

  await expect.element(button).toHaveAttribute('aria-expanded', 'false');
  expect(screen.getByRole('navigation', { name: 'Admin' }).elements()).toHaveLength(0);
  expect(screen.getByRole('heading', { level: 1 }).element()).toBe(heading);
});

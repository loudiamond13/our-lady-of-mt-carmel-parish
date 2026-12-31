import '../../../index.css';

import axe from 'axe-core';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { beforeEach, expect, test } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { forgetVisit } from '@/hooks/useArrival';

import * as c from '../../../../test/contract';
import DashboardPage from './DashboardPage';

beforeEach(() => {
  forgetVisit();
  document.title = 'Before the first page';
});

async function open(width: number) {
  await page.viewport(width, 900);
  const router = createMemoryRouter([
    {
      path: '/',
      element: (
        <main className="bg-page-admin">
          <DashboardPage />
        </main>
      ),
    },
  ]);
  const screen = await render(<RouterProvider router={router} />);
  await c.fontsReady();
  const heading = screen.getByRole('heading', { level: 1, name: 'Dashboard' }).element();
  const sentence = screen.getByText('This page is not ready yet.').element();
  return { screen, heading, sentence, panel: sentence.parentElement! };
}

const style = (element: Element) => getComputedStyle(element);
const box = (element: Element) => element.getBoundingClientRect();

test('it is named "Dashboard | OLMC Admin", and holds the heading and the one sentence only', async () => {
  const { screen } = await open(1440);

  await expect.poll(() => document.title).toBe('Dashboard | OLMC Admin');
  // D-253, D-254: no names, numbers or data.
  expect(screen.getByRole('main').element().textContent).toBe('DashboardThis page is not ready yet.');
  expect(screen.getByRole('main').element().querySelectorAll('a, button, input')).toHaveLength(0);
});

test.for([390, 834, 1440])('at %i px there is one top heading, of 34 px', async (width) => {
  const { screen, heading } = await open(width);

  expect(screen.container.querySelectorAll('h1')).toHaveLength(1);
  const { fontSize, fontWeight, lineHeight, letterSpacing } = style(heading);
  expect([fontSize, fontWeight, lineHeight, letterSpacing]).toEqual(['34px', '700', '39.1px', '-0.68px']);
  expect(style(heading).fontFamily).toContain('Red Hat Display');
});

test.for([390, 834, 1440])('at %i px the sentence sits in a white panel of about 74 px', async (width) => {
  const { sentence, panel } = await open(width);
  const s = style(panel);

  expect([s.backgroundColor, s.borderTopWidth, s.borderTopColor]).toEqual([c.white, '1px', c.borderPanel]);
  expect([s.borderRadius, s.padding, s.boxShadow]).toEqual(['18px', '24px', 'none']);
  expect([style(sentence).fontSize, style(sentence).color]).toEqual(['16px', c.textBody]);
  expect(box(panel).height).toBe(74);
});

test.for([834, 1440])('at %i px the heading is dark, with a blue ring, 26 px above the panel', async (width) => {
  const { heading, panel } = await open(width);

  expect(style(heading).color).toBe(c.ink);
  expect(style(heading).getPropertyValue('--focus-color')).toBe('#2446e0');
  expect(box(panel).top - box(heading).bottom).toBe(26);
  expect(box(heading).top).toBe(0);
});

test('on a phone the heading is white on a navy band, with a gold ring', async () => {
  const { heading, panel } = await open(390);
  const band = heading.parentElement!;

  expect(style(heading).color).toBe(c.white);
  expect(style(band).backgroundColor).toBe(c.navy);
  expect(style(heading).getPropertyValue('--focus-color')).toBe('#ffc857');
  // The panel keeps the blue ring of light surfaces.
  expect(style(panel).getPropertyValue('--focus-color')).toBe('#2446e0');
  // The band goes to both edges. It starts 26 px below the header row and ends with 20 px of navy.
  expect([box(band).left, box(band).width]).toEqual([0, 390]);
  expect(style(band).padding).toBe('26px 20px 20px');
  // The main area has 28 px above and 20 px at each side.
  expect(box(panel).top - box(band).bottom).toBe(28);
  expect([box(panel).left, box(panel).right]).toEqual([20, 370]);
});

test('the heading takes no focus on the first page', async () => {
  const { heading } = await open(1440);

  await expect.poll(() => document.title).toBe('Dashboard | OLMC Admin');
  expect(document.activeElement).not.toBe(heading);
});

test('axe finds nothing', async () => {
  const { screen } = await open(1440);

  const { violations } = await axe.run(screen.getByRole('main').element());

  expect(violations.map((violation) => violation.id)).toEqual([]);
});

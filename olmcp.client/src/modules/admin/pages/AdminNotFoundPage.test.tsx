import '../../../index.css';

import axe from 'axe-core';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { beforeEach, expect, test } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { forgetVisit } from '@/hooks/useArrival';

import * as c from '../../../../test/contract';
import AdminNotFoundPage from './AdminNotFoundPage';

beforeEach(() => {
  forgetVisit();
  document.title = 'Before the first page';
});

async function open(width: number) {
  await page.viewport(width, 900);
  const router = createMemoryRouter(
    [
      {
        path: '*',
        element: (
          <main className="bg-page-admin">
            <AdminNotFoundPage />
          </main>
        ),
      },
    ],
    { initialEntries: ['/admin/typed-by-somebody'] },
  );
  const screen = await render(<RouterProvider router={router} />);
  await c.fontsReady();
  const main = screen.getByRole('main');
  const text = main.getByText('It may have moved, or the address may be mistyped.');
  return { screen, router, main, text, button: main.getByRole('link', { name: 'Go to the dashboard' }) };
}

test('the words of D-265, one button to the dashboard, and the tab title of D-285', async () => {
  const { main, text, button } = await open(1440);

  await expect.element(main.getByRole('heading', { level: 1, name: 'We could not find that page.' })).toBeVisible();
  await expect.element(text).toBeVisible();
  await expect.element(button).toHaveAttribute('href', '/admin');
  await expect.poll(() => document.title).toBe('Page not found | OLMC Admin');
  // No other link, and never the typed address.
  expect(main.element().querySelectorAll('a')).toHaveLength(1);
  expect(document.body.textContent).not.toContain('typed-by-somebody');
});

test('the button opens the dashboard address', async () => {
  const { router, button } = await open(1440);

  await button.click();

  await expect.poll(() => router.state.location.pathname).toBe('/admin');
});

test.for([390, 834, 1440])('at %i px the words and the button sit in the white panel', async (width) => {
  const { text, button } = await open(width);
  const panel = text.element().parentElement!;
  const link = button.element();
  // The shared mouse may rest where the button now is, which would show its hover color.
  await text.hover();

  expect(getComputedStyle(panel).backgroundColor).toBe(c.white);
  expect(panel.contains(link)).toBe(true);
  expect(getComputedStyle(link).backgroundColor).toBe(c.primary);
  expect(link.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
  const wide = link.getBoundingClientRect().width;
  // On a phone it fills the panel, less its border and padding. From a tablet it is as wide as its words.
  expect(wide === panel.getBoundingClientRect().width - 50).toBe(width < 768);
  expect(wide < 220).toBe(width >= 768);
});

// The longest word of the three admin messages is on this button.
test('on a narrow phone with text at 200% the button holds its words', async () => {
  document.documentElement.style.fontSize = '200%';
  const { text, button } = await open(320);

  expect([...c.wordsOutside(text.element()), ...c.wordsOutside(button.element())]).toEqual([]);
  document.documentElement.style.fontSize = '';
});

test('axe finds nothing', async () => {
  const { main } = await open(390);

  const { violations } = await axe.run(main.element());

  expect(violations.map((violation) => violation.id)).toEqual([]);
});

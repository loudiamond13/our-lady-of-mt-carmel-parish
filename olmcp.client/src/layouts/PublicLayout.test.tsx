import '../index.css';

import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { beforeEach, expect, test } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import PublicLayout from './PublicLayout';

beforeEach(async () => {
  await page.viewport(1440, 900);
});

async function open() {
  const router = createMemoryRouter([
    {
      Component: PublicLayout,
      children: [
        { path: '/', element: <p>The page itself</p> },
        { path: '*', element: <p>Another page</p> },
      ],
    },
  ]);
  const screen = await render(<RouterProvider router={router} />);
  return { screen, router };
}

test('the header holds the parish name as a link to the home page', async () => {
  const { screen } = await open();

  const link = screen.getByRole('banner').getByRole('link', { name: 'Our Lady of Mt. Carmel Parish' });

  await expect.element(link).toHaveAttribute('href', '/');
});

test('the page shows inside the one main landmark', async () => {
  const { screen } = await open();

  await expect.element(screen.getByRole('main').getByText('The page itself')).toBeVisible();
  expect(screen.getByRole('main').elements()).toHaveLength(1);
});

test('the skip link is the first Tab stop, and it moves focus to the main area', async () => {
  const { screen } = await open();
  const skip = screen.getByRole('link', { name: 'Skip to main content' });

  await userEvent.tab();
  await expect.element(skip).toHaveFocus();
  // It lies on the navy header, so its ring is gold.
  expect(getComputedStyle(skip.element()).outlineColor).toBe('rgb(255, 200, 87)');

  await userEvent.keyboard('{Enter}');

  await expect.element(screen.getByRole('main')).toHaveFocus();
  await expect.element(screen.getByRole('main')).toHaveAttribute('tabindex', '-1');
});

test('a page change keeps the same header', async () => {
  const { screen, router } = await open();
  const header = screen.getByRole('banner').element();

  await router.navigate('/news');

  await expect.element(screen.getByText('Another page')).toBeVisible();
  expect(screen.getByRole('banner').element()).toBe(header);
});

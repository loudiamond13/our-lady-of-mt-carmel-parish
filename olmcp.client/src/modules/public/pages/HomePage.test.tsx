import { createMemoryRouter, Link } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { beforeEach, expect, test } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { forgetVisit } from '@/hooks/useArrival';

import HomePage from './HomePage';

const parish = 'Our Lady of Mt. Carmel Parish';

beforeEach(() => {
  forgetVisit();
  document.title = 'Before the page';
});

test('the home page has the parish name as its level 1 heading and tab title', async () => {
  const screen = await render(<RouterProvider router={createMemoryRouter([{ path: '/', Component: HomePage }])} />);

  await expect.element(screen.getByRole('heading', { level: 1 })).toHaveTextContent(parish);
  await expect.poll(() => document.title).toBe(parish);
});

test('after a link its heading has focus', async () => {
  const router = createMemoryRouter(
    [
      { path: '/', Component: HomePage },
      { path: '/from', element: <Link to="/">Home link</Link> },
    ],
    { initialEntries: ['/from'] },
  );
  const screen = await render(<RouterProvider router={router} />);

  await screen.getByRole('link', { name: 'Home link' }).click();

  await expect.element(screen.getByRole('heading', { level: 1, name: parish })).toHaveFocus();
});

// D-249, D-272: nothing but the welcome area, and nothing that stands for a Mass.
test('the home page holds the welcome area and nothing else', async () => {
  await page.viewport(1440, 900);
  const screen = await render(<RouterProvider router={createMemoryRouter([{ path: '/', Component: HomePage }])} />);

  await expect.element(screen.getByRole('link', { name: 'See Mass Times' })).toBeVisible();
  await expect.element(screen.getByRole('link', { name: 'Plan a Visit' })).toBeVisible();
  expect(screen.container.children).toHaveLength(1);
  expect(screen.container.textContent).toBe(
    'Welcome homeOur Lady of Mt. Carmel ParishA Catholic community gathered in faith, prayer and service. ' +
      'Join us for Mass, the sacraments and parish life.See Mass TimesPlan a Visit',
  );
});

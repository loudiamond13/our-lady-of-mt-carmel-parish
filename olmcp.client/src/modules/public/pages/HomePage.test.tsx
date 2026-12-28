import { createMemoryRouter, Link } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { beforeEach, expect, test } from 'vitest';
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

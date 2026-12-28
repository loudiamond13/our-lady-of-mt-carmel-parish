import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { expect, test } from 'vitest';
import { render } from 'vitest-browser-react';

import PublicLayout from './PublicLayout';

const router = () =>
  createMemoryRouter([{ Component: PublicLayout, children: [{ path: '/', element: <p>The page itself</p> }] }]);

test('the header holds the parish name as a link to the home page', async () => {
  const screen = await render(<RouterProvider router={router()} />);

  const link = screen.getByRole('banner').getByRole('link', { name: 'Our Lady of Mt. Carmel Parish' });

  await expect.element(link).toHaveAttribute('href', '/');
});

test('the page shows inside the one main landmark', async () => {
  const screen = await render(<RouterProvider router={router()} />);

  await expect.element(screen.getByRole('main').getByText('The page itself')).toBeVisible();
  expect(screen.getByRole('main').elements()).toHaveLength(1);
});

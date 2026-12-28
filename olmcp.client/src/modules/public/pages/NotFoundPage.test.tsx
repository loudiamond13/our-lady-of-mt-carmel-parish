import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { expect, test } from 'vitest';
import { render } from 'vitest-browser-react';

import NotFoundPage from './NotFoundPage';

// The page holds links, so it needs a router around it.
const shown = () => render(<RouterProvider router={createMemoryRouter([{ path: '/', Component: NotFoundPage }])} />);

test('the page says in plain words that nothing was found', async () => {
  const screen = await shown();

  await expect
    .element(screen.getByRole('heading', { level: 1 }))
    .toHaveTextContent('We could not find that page.');
  await expect.element(screen.getByText('It may have moved, or the address may be mistyped.')).toBeVisible();
});

test('the page offers the home page, Mass Times and News', async () => {
  const screen = await shown();

  await expect.element(screen.getByRole('link', { name: 'Go to the home page' })).toHaveAttribute('href', '/');
  await expect.element(screen.getByRole('link', { name: 'Mass Times' })).toHaveAttribute('href', '/mass-times');
  await expect.element(screen.getByRole('link', { name: 'News' })).toHaveAttribute('href', '/news');
});

import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { expect, test } from 'vitest';
import { render } from 'vitest-browser-react';

import type { PageEntry } from '@/core/routes/pageList';

import NotReadyPage from './NotReadyPage';

const give: PageEntry = {
  address: '/give',
  heading: 'Give',
  title: 'Give | Our Lady of Mt. Carmel Parish',
  description: 'Give at Our Lady of Mt. Carmel Parish.',
  ready: false,
};

const shown = () =>
  render(<RouterProvider router={createMemoryRouter([{ path: '/', element: <NotReadyPage page={give} /> }])} />);

test('the page has its title as the level 1 heading and says it is not ready', async () => {
  const screen = await shown();

  await expect.element(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Give');
  await expect.element(screen.getByText('This page is not ready yet.')).toBeVisible();
});

// D-248 and UP-32: nothing else, so nothing made up.
test('the page holds the title and the sentence only', async () => {
  const screen = await shown();
  await expect.element(screen.getByRole('heading', { level: 1 })).toBeVisible();

  expect(screen.container.textContent).toBe('GiveThis page is not ready yet.');
});

test('the tab title is that of the page', async () => {
  await shown();

  await expect.poll(() => document.title).toBe('Give | Our Lady of Mt. Carmel Parish');
});

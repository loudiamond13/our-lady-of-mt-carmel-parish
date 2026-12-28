import axe from 'axe-core';
import { beforeEach, expect, test } from 'vitest';
import { render } from 'vitest-browser-react';

import App from './App';

// The test page has an address of its own.
beforeEach(() => {
  window.history.replaceState(null, '', '/');
});

const parishName = { level: 1, name: 'Our Lady of Mt. Carmel Parish' } as const;

test('the parish name is the only level 1 heading, inside the main landmark', async () => {
  const screen = await render(<App />);

  const heading = screen.getByRole('main').getByRole('heading', parishName);

  await expect.element(heading).toBeVisible();
  expect(screen.getByRole('heading', { level: 1 }).elements()).toHaveLength(1);
});

test('axe finds nothing on the rendered page', async () => {
  const screen = await render(<App />);
  await expect.element(screen.getByRole('main').getByRole('heading', parishName)).toBeVisible();

  const { violations } = await axe.run(document.body);

  expect(violations.map((violation) => violation.id)).toEqual([]);
});

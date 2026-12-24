import axe from 'axe-core';
import { afterEach, beforeEach, expect, test, vi, type MockInstance } from 'vitest';
import { render } from 'vitest-browser-react';

import App from './App';

// The browser console must stay clean.
let consoleSpies: MockInstance[];

beforeEach(() => {
  consoleSpies = [vi.spyOn(console, 'error'), vi.spyOn(console, 'warn')];
});

afterEach(() => {
  for (const spy of consoleSpies) {
    expect(spy).not.toHaveBeenCalled();
  }
  vi.restoreAllMocks();
});

test('the parish name is the only level 1 heading, inside the main landmark', async () => {
  const screen = await render(<App />);

  const heading = screen.getByRole('main').getByRole('heading', { level: 1, name: 'Our Lady of Mt. Carmel Parish' });

  await expect.element(heading).toBeVisible();
  expect(screen.getByRole('heading', { level: 1 }).elements()).toHaveLength(1);
});

test('axe finds nothing on the rendered page', async () => {
  const screen = await render(<App />);
  await expect.element(screen.getByRole('main')).toBeVisible();

  const { violations } = await axe.run(document.body);

  expect(violations.map((violation) => violation.id)).toEqual([]);
});

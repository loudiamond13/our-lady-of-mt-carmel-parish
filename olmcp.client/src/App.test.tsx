import { useQueryClient } from '@tanstack/react-query';
import axe from 'axe-core';
import { beforeEach, expect, test, vi } from 'vitest';
import { render } from 'vitest-browser-react';

import { queryClient } from '@/core/api/queryClient';

import App from './App';

// When on, the router holds one page that only asks which query client it has.
const probe = vi.hoisted(() => ({ on: false }));
vi.mock('@/core/routes/router', async (importOriginal) => {
  const real = await importOriginal<typeof import('@/core/routes/router')>();
  const { createElement } = await import('react');
  const { createMemoryRouter } = await import('react-router');
  function Probe() {
    return createElement('p', null, useQueryClient() === queryClient ? "the app's client" : 'another client');
  }
  return {
    ...real,
    createAppRouter: () =>
      probe.on ? createMemoryRouter([{ path: '*', element: createElement(Probe) }]) : real.createAppRouter(),
  };
});

// The test page has an address of its own.
beforeEach(() => {
  probe.on = false;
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

test("every page inside the router has the app's query client", async () => {
  probe.on = true;

  const screen = await render(<App />);

  await expect.element(screen.getByText("the app's client")).toBeVisible();
});

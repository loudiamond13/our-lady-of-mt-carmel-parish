import axe from 'axe-core';
import { RouterProvider } from 'react-router/dom';
import { expect, test, vi } from 'vitest';
import { render } from 'vitest-browser-react';

import { createAppRouter } from './router';

// A page file is noted the first time anything asks for it.
const asked = vi.hoisted((): string[] => []);

vi.mock('@/modules/public/pages/HomePage', (original) => {
  asked.push('home');
  return original();
});
vi.mock('@/modules/public/pages/NewsPage', (original) => {
  asked.push('news');
  return original();
});
vi.mock('@/modules/public/pages/NotFoundPage', (original) => {
  asked.push('not found');
  return original();
});

const parish = 'Our Lady of Mt. Carmel Parish';

async function openAt(address: string) {
  window.history.replaceState(null, '', address);
  const screen = await render(<RouterProvider router={createAppRouter()} />);
  const heading = (name: string) => screen.getByRole('main').getByRole('heading', { level: 1, name });
  return {
    screen,
    heading,
    toNews: () => screen.getByRole('main').getByRole('link', { name: 'News' }).click(),
    toHome: () => screen.getByRole('banner').getByRole('link', { name: parish }).click(),
  };
}

// First in this file: a page file stays loaded once a test has opened it.
test('a page file is not asked for before its page opens', async () => {
  const app = await openAt('/no-such-page');
  await expect.element(app.heading('We could not find that page.')).toBeVisible();
  expect(asked).toEqual(['not found']);

  await app.toNews();
  await expect.element(app.heading('News')).toBeVisible();
  expect(asked).toEqual(['not found', 'news']);

  await app.toHome();
  await expect.element(app.heading(parish)).toBeVisible();
  expect(asked).toEqual(['not found', 'news', 'home']);
});

test('going between pages keeps the same header', async () => {
  const app = await openAt('/no-such-page');
  await expect.element(app.heading('We could not find that page.')).toBeVisible();
  const header = app.screen.getByRole('banner').element();

  await app.toNews();
  await expect.element(app.heading('News')).toBeVisible();
  expect(app.screen.getByRole('banner').element()).toBe(header);

  await app.toHome();
  await expect.element(app.heading(parish)).toBeVisible();
  expect(app.screen.getByRole('banner').element()).toBe(header);
});

for (const [address, name] of [
  ['/', parish],
  ['/news', 'News'],
  ['/no-such-page', 'We could not find that page.'],
] as const) {
  test(`axe finds nothing at ${address}`, async () => {
    const app = await openAt(address);
    await expect.element(app.heading(name)).toBeVisible();

    const { violations } = await axe.run(document.body);

    expect(violations.map((violation) => violation.id)).toEqual([]);
  });
}

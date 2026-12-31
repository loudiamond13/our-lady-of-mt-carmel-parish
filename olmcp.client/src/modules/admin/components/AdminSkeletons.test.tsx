import '../../../index.css';

import type { ReactNode } from 'react';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { afterEach, expect, test } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import * as c from '../../../../test/contract';
import AdminNotReadyPage from '../pages/AdminNotReadyPage';
import { adminPage } from '../pages/adminPageList';
import { adminSkeleton } from './AdminSkeletons';

const widths = [320, 390, 768, 1280, 1440];

afterEach(() => {
  document.documentElement.style.fontSize = '';
});

async function beside(width: number, real: ReactNode, address: string) {
  await page.viewport(width, 1000);
  const router = createMemoryRouter([
    {
      path: '/',
      element: (
        <>
          <div data-testid="real">{real}</div>
          <div data-testid="shape">{adminSkeleton(address)}</div>
        </>
      ),
    },
  ]);
  const screen = await render(<RouterProvider router={router} />);
  await c.fontsReady();
  const part = (id: string) => {
    const found = screen.getByTestId(id).element();
    if (!(found instanceof HTMLElement)) throw new Error(`there is no ${id} part`);
    return found;
  };
  return { screen, real: part('real'), shape: part('shape') };
}

function places(box: HTMLElement, selector: string) {
  const from = box.getBoundingClientRect();
  return [...box.querySelectorAll(selector)].map((element) => {
    const to = element.getBoundingClientRect();
    return [to.left - from.left, to.top - from.top, to.width, to.height].map((value) => Math.round(value * 100) / 100);
  });
}

const height = (box: HTMLElement) => box.getBoundingClientRect().height;

test.for(
  widths.flatMap((width) =>
    (['/admin/mass-schedule', '/admin/news-and-bulletin-board'] as const).map((address) => ({ width, address })),
  ),
)('at $width px the skeleton of $address is as high as the page', async ({ width, address }) => {
  const { real, shape } = await beside(width, <AdminNotReadyPage address={address} />, address);

  expect(height(shape)).toBeGreaterThan(100);
  expect(height(shape)).toBe(height(real));
  expect(places(shape, 'h1, p, .rounded-panel')).toEqual(places(real, 'h1, p, .rounded-panel'));
  expect([...shape.querySelectorAll('h1, p')].map((line) => line.textContent)).toEqual([
    adminPage(address).heading,
    'This page is not ready yet.',
  ]);
});

test.for([
  { width: 390, title: c.placeholderNavy },
  { width: 1440, title: c.placeholderLight },
])('at $width px the title shape has the color of what it lies on', async ({ width, title }) => {
  const { shape } = await beside(width, null, '/admin');
  const [heading, sentence] = [...shape.querySelectorAll('h1, p')].map((line) => line.firstElementChild!);

  expect(getComputedStyle(heading!).backgroundColor).toBe(title);
  expect(getComputedStyle(heading!.firstElementChild!).visibility).toBe('hidden');
  // In the white panel.
  expect(getComputedStyle(sentence!).backgroundColor).toBe(c.divider);
  expect(shape.querySelectorAll('a, button, input')).toHaveLength(0);
});

test('on a desktop the title line is 39 px and the panel about 74', async () => {
  const { shape } = await beside(1440, null, '/admin');
  const [heading, panel] = places(shape, 'h1, .rounded-panel');

  expect(heading![3]).toBeCloseTo(39, 0);
  expect(panel![1]! - heading![1]! - heading![3]!).toBeCloseTo(26, 1);
  expect(panel![3]).toBeCloseTo(74, 0);
});

test('an unknown admin address shows the words of "not found" as shapes', async () => {
  const { shape } = await beside(1440, null, '/admin/no-such-page');

  expect([...shape.querySelectorAll('h1, p')].map((line) => line.textContent)).toEqual([
    'We could not find that page.',
    'It may have moved, or the address may be mistyped.',
  ]);
});

test('an address outside the admin portal has no admin shapes', () => {
  expect(adminSkeleton('/')).toBeNull();
  expect(adminSkeleton('/news')).toBeNull();
  expect(adminSkeleton('/administration')).toBeNull();
});

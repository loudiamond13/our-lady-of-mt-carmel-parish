import '../../../index.css';

import type { ReactNode } from 'react';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { afterEach, expect, test } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { innerPages, notReadyText, pageList } from '@/core/routes/pageList';

import * as c from '../../../../test/contract';
import NotFoundPage from '../pages/NotFoundPage';
import NotReadyPage from '../pages/NotReadyPage';
import { publicSkeleton } from './PublicSkeletons';
import { WelcomeArea } from './WelcomeArea';

const widths = [320, 390, 768, 1280, 1440];

afterEach(() => {
  document.documentElement.style.fontSize = '';
});

const entry = (address: string) => pageList.find((known) => known.address === address)!;

// The real part and its skeleton, one below the other, each as the only child of its own box.
async function beside(width: number, real: ReactNode, address: string) {
  await page.viewport(width, 1000);
  const router = createMemoryRouter([
    {
      path: '/',
      element: (
        <>
          <div data-testid="real">{real}</div>
          <div data-testid="shape">{publicSkeleton(address)}</div>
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

// Where each of the elements stands in its own box.
function places(box: HTMLElement, selector: string) {
  const from = box.getBoundingClientRect();
  return [...box.querySelectorAll(selector)].map((element) => {
    const to = element.getBoundingClientRect();
    return [to.left - from.left, to.top - from.top, to.width, to.height].map((value) => Math.round(value * 100) / 100);
  });
}

const height = (box: HTMLElement) => box.getBoundingClientRect().height;

test.for(widths)('at %i px the home skeleton is as high as the welcome area, each part in its place', async (width) => {
  const { real, shape } = await beside(width, <WelcomeArea />, '/');

  expect(height(shape)).toBeGreaterThan(400);
  expect(height(shape)).toBe(height(real));
  // The heading, the paragraphs and the frame of the arch.
  const parts = 'h1, p, .rounded-t-arch-phone';
  expect(places(shape, parts)).toEqual(places(real, parts));
});

test.for(widths)('at %i px the two buttons of the home skeleton have the sizes of the real ones', async (width) => {
  const { real, shape } = await beside(width, <WelcomeArea />, '/');
  const buttons = shape.querySelectorAll('.absolute.inset-0.animate-skeleton');

  expect(buttons).toHaveLength(width < 768 ? 0 : 2);
  expect(places(shape, '.absolute.inset-0.animate-skeleton')).toEqual(places(real, 'a'));
});

test.for([390, 1440])(
  'at %i px every word of the home skeleton is under a shape, and nothing takes focus',
  async (width) => {
    const { shape } = await beside(width, <WelcomeArea />, '/');
    const lines = [...shape.querySelectorAll('h1, p')];

    expect(lines).toHaveLength(width < 768 ? 2 : 3);
    for (const line of lines) {
      const covered = line.firstElementChild!;
      expect(covered.textContent).toBe(line.textContent);
      expect(getComputedStyle(covered.firstElementChild!).visibility).toBe('hidden');
      expect(getComputedStyle(covered).backgroundColor).toBe(c.placeholderNavy);
    }
    expect(shape.querySelectorAll('a, button, input')).toHaveLength(0);
    expect(shape.querySelector('img')).toBeNull();
    // The ridgeline is drawn as it is.
    expect(shape.querySelector('svg polygon')).not.toBeNull();
    // The arch is a shape that fades, so its frame has no color of its own.
    const arch = shape.querySelector('.rounded-t-arch-phone')!;
    expect(getComputedStyle(arch).backgroundColor).toBe(c.clear);
    expect(getComputedStyle(arch.firstElementChild!).backgroundColor).toBe(c.placeholderNavy);
  },
);

test.for(
  widths.flatMap((width) => ['/news', '/bulletin-board', '/mass-intentions'].map((address) => ({ width, address }))),
)(
  'at $width px the skeleton of $address is as high as the page, with a title and a sentence',
  async ({ width, address }) => {
    const { real, shape } = await beside(width, <NotReadyPage page={entry(address)} />, address);

    expect(height(shape)).toBe(height(real));
    expect(places(shape, 'h1, p')).toEqual(places(real, 'h1, p'));
    expect([...shape.querySelectorAll('h1, p')].map((line) => line.textContent)).toEqual([
      entry(address).heading,
      'This page is not ready yet.',
    ]);
  },
);

// D-248: a page that is built needs shapes of its own.
test.for(innerPages)(
  'the shapes of $address say "not ready" exactly when its mark does',
  async ({ address, ready }) => {
    const { shape } = await beside(1440, null, address);

    expect(shape.textContent.includes(notReadyText)).toBe(!ready);
  },
);

test.for([
  { width: 1440, title: 50.59, sentence: 25.5 },
  { width: 834, title: 44, sentence: 25.5 },
  { width: 390, title: 36.8, sentence: 24 },
])('at $width px the lines of a public page are those of the contract', async ({ width, title, sentence }) => {
  const { shape } = await beside(width, null, '/news');
  const [heading, text] = places(shape, 'h1, p');

  expect(heading![3]).toBeCloseTo(title, 1);
  expect(text![3]).toBeCloseTo(sentence, 1);
  expect(text![1]! - heading![1]! - heading![3]!).toBeCloseTo(12, 1);
});

test.for(widths)('at %i px an unknown address shows the words of "not found" as shapes', async (width) => {
  const { real, shape } = await beside(width, <NotFoundPage />, '/no-such-page');

  expect([...shape.querySelectorAll('h1, p')].map((line) => line.textContent)).toEqual([
    'We could not find that page.',
    'It may have moved, or the address may be mistyped.',
  ]);
  // Its message starts where the title shape does. The button and links come with the page.
  expect(places(shape, 'h1, p')).toEqual(places(real, 'h1, p'));
  expect(shape.querySelectorAll('a, button')).toHaveLength(0);
});

test('at 320 px with text at 200% the skeleton still wraps as the page does', async () => {
  document.documentElement.style.fontSize = '200%';
  const { real, shape } = await beside(320, <WelcomeArea />, '/');

  expect(height(shape)).toBe(height(real));
});

test('an admin address has no public shapes', () => {
  expect(publicSkeleton('/admin')).toBeNull();
  expect(publicSkeleton('/admin/mass-schedule')).toBeNull();
});

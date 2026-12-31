import '../index.css';

import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { mainId } from '@/components/SkipLink';

import * as c from '../../test/contract';
import AdminFirstLoad from './AdminFirstLoad';
import AdminLayout from './AdminLayout';

const sizes = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'tablet', width: 834, height: 1194 },
  { name: 'phone', width: 390, height: 844 },
] as const;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
});

afterEach(() => {
  vi.useRealTimers();
});

// Two frames: React ends what it started. Vitest's own polling moves a faked clock, so nothing here polls.
const settle = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));

const after = async (ms: number) => {
  await settle();
  await vi.advanceTimersByTimeAsync(ms);
  await settle();
};

async function open(width: number, height: number, part: 'first load' | 'layout') {
  await page.viewport(width, height);
  const Component = part === 'layout' ? AdminLayout : AdminFirstLoad;
  const router = createMemoryRouter([{ path: '*', Component }], { initialEntries: ['/admin'] });
  const screen = await render(<RouterProvider router={router} />);
  await c.fontsReady();
  await settle();
  const header = screen.container.querySelector('header')!;
  const shapes = () => [...screen.container.querySelectorAll<HTMLElement>('.animate-skeleton')];
  const line = screen.container.querySelector('output');
  return { screen, header, shapes, line };
}

const box = (element: Element) => {
  const { left, top, width, height } = element.getBoundingClientRect();
  return [left, top, width, height].map((value) => Math.round(value * 100) / 100);
};
const place = (element: Element) => {
  const { left, width, height } = element.getBoundingClientRect();
  return [left, width, height];
};
const style = (element: Element) => getComputedStyle(element);
const seen = (element: Element) => element.checkVisibility({ visibilityProperty: true });
const surface = (header: Element) => [style(header).backgroundColor, style(header).borderRightWidth, ...box(header)];

test.for(sizes)('on a $name the shapes take the place and look of the real menu', async ({ name, width, height }) => {
  const real = await open(width, height, 'layout');
  const expected = surface(real.header);
  // On a phone the navy of the page heading follows the real header. Here the header has that room itself (UP-11).
  if (name === 'phone') expected[5] = Number(expected[5]) + 20;
  await real.screen.unmount();

  const first = await open(width, height, 'first load');

  expect(surface(first.header)).toEqual(expected);
});

// The items of the real menu are its links, seven and then two at the bottom.
test.for(sizes.filter(({ name }) => name !== 'phone'))(
  'on a $name each of the nine items has its shape where the item will be',
  async ({ name, width, height }) => {
    const real = await open(width, height, 'layout');
    const items = [...real.header.querySelectorAll('li a')].map(box);
    await real.screen.unmount();

    const first = await open(width, height, 'first load');
    const shapes = [...first.header.querySelectorAll('li > .animate-skeleton')];

    expect(items).toHaveLength(9);
    expect(shapes.map(box)).toEqual(items);
    expect(shapes.map((shape) => style(shape).borderRadius)).toEqual(
      Array(9).fill(name === 'tablet' ? '12px' : '10px'),
    );
  },
);

test('on a phone there are shapes for the logo, the two lines and the menu button', async () => {
  const real = await open(390, 844, 'layout');
  const button = box(real.header.querySelector('button')!);
  await real.screen.unmount();

  const first = await open(390, 844, 'first load');
  const shapes = first.shapes();

  expect(shapes).toHaveLength(4);
  expect(box(shapes.at(-1)!)).toEqual(button);
  expect(shapes.map((shape) => style(shape).backgroundColor)).toEqual(Array(4).fill(c.placeholderNavy));
});

test.for(sizes)(
  'on a $name it holds no word, link or button, and screen readers skip the shapes',
  async ({ width, height }) => {
    const app = await open(width, height, 'first load');
    await after(200);

    expect(app.header.textContent).toBe('');
    expect(app.header.getAttribute('aria-hidden')).toBe('true');
    expect(app.screen.container.textContent).toBe('Loading.');
    expect(app.screen.container.querySelectorAll('a, button, input')).toHaveLength(0);
  },
);

test('the white surfaces have the shapes of the dividers', async () => {
  const app = await open(1440, 900, 'first load');

  expect(app.shapes().map((shape) => style(shape).backgroundColor)).toEqual(Array(12).fill(c.divider));
});

test('the page area is the busy main area, on the admin page color', async () => {
  const app = await open(1440, 900, 'first load');
  const main = app.screen.getByRole('main').element();

  expect(main.id).toBe(mainId);
  expect(main.getAttribute('aria-busy')).toBe('true');
  expect(main.textContent).toBe('');
  expect(main.parentElement && style(main.parentElement).backgroundColor).toBe(c.pageAdmin);
});

test('the shapes keep their room but do not show for 200 ms, and then "Loading." is said', async () => {
  const app = await open(1440, 900, 'first load');
  const places = app.shapes().map(box);

  await after(199);
  expect(app.shapes().filter(seen)).toEqual([]);
  expect(app.line?.textContent).toBe('');

  await after(1);

  expect(app.shapes().every(seen)).toBe(true);
  expect(app.shapes().map(box)).toEqual(places);
  expect(app.line?.textContent).toBe('Loading.');
  // Outside the busy area, or it may not be read.
  expect(app.line?.closest('[aria-busy]')).toBeNull();
});

test.for(sizes)(
  'on a $name with text at 200% the logo has its shape in its place',
  async (size, { onTestFinished }) => {
    onTestFinished(() => {
      document.documentElement.style.fontSize = '';
    });
    document.documentElement.style.fontSize = '200%';
    const real = await open(size.width, size.height, 'layout');
    const mark = place(real.header.querySelector('svg')!);
    await real.screen.unmount();

    const first = await open(size.width, size.height, 'first load');

    // The logo in the admin portal does not grow with the text (D-341).
    expect(mark.slice(1)).toEqual([40, 40]);
    expect(place(first.shapes()[0]!)).toEqual(mark);
  },
);

test('on a small phone with text at 200% the shapes stay on the screen', async ({ onTestFinished }) => {
  onTestFinished(() => {
    document.documentElement.style.fontSize = '';
  });
  document.documentElement.style.fontSize = '200%';
  const real = await open(320, 640, 'layout');
  const button = place(real.header.querySelector('button')!);
  await real.screen.unmount();

  const app = await open(320, 640, 'first load');

  expect(place(app.shapes().at(-1)!)).toEqual(button);

  expect(app.shapes().filter((shape) => shape.getBoundingClientRect().right > 320)).toEqual([]);
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
});

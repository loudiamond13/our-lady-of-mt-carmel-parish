import '../index.css';

import { afterEach, expect, test, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { countListeners } from '../../test/listeners';
import { useScreenRange } from './useScreenRange';

afterEach(() => {
  vi.restoreAllMocks();
});

function Range() {
  return <p>{useScreenRange()}</p>;
}

async function open(width: number, height = 900) {
  await page.viewport(width, height);
  const screen = await render(<Range />);
  const range = () => screen.container.textContent;
  return { screen, range };
}

test.for([
  [320, 'phone'],
  [767, 'phone'],
  [768, 'tablet'],
  [1279, 'tablet'],
  [1280, 'desktop'],
  [1920, 'desktop'],
] as const)('at %i px the range is %s', async ([width, expected]) => {
  const app = await open(width);

  expect(app.range()).toBe(expected);
});

test('it changes when the window does', async () => {
  const app = await open(390);

  for (const [width, expected] of [
    [768, 'tablet'],
    [1280, 'desktop'],
    [1279, 'tablet'],
    [767, 'phone'],
  ] as const) {
    await page.viewport(width, 900);
    await expect.poll(app.range).toBe(expected);
  }
});

test('a very low screen keeps the range of its width', async () => {
  const app = await open(844, 390);

  expect(app.range()).toBe('tablet');
});

test('its listeners go when the part goes', async () => {
  const listeners = countListeners((target) => target instanceof MediaQueryList);
  const app = await open(390);
  expect(listeners()).toBeGreaterThan(0);

  await app.screen.unmount();

  expect(listeners()).toBe(0);
});

import { afterEach, beforeEach, expect, test, vi, type MockInstance } from 'vitest';
import { page } from 'vitest/browser';

// A new query gives a new copy of main.tsx, so its code runs again.
const runMain = (copy: string): Promise<unknown> => import(/* @vite-ignore */ `./main.tsx?${copy}`);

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
  document.body.replaceChildren();
});

test('the page is rendered into the element with id root', async () => {
  const root = document.createElement('div');
  root.id = 'root';
  document.body.append(root);

  await runMain('with-root');

  await expect.element(page.getByRole('heading', { level: 1 })).toHaveTextContent('Our Lady of Mt. Carmel Parish');
  expect(root.querySelector('h1')).not.toBeNull();
});

test('a clear error is thrown when the element with id root is missing', async () => {
  await expect(runMain('without-root')).rejects.toThrow('The page has no element with id "root".');
});

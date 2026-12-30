import { afterEach, expect, test, vi } from 'vitest';
import { page } from 'vitest/browser';

const made = vi.hoisted(() => ({ routers: 0 }));
vi.mock('@/core/routes/router', async (importOriginal) => {
  const real = await importOriginal<typeof import('@/core/routes/router')>();
  return {
    ...real,
    createAppRouter: () => {
      made.routers += 1;
      return real.createAppRouter();
    },
  };
});

// A new query gives a new copy of main.tsx, so its code runs again.
const runMain = (copy: string): Promise<unknown> => import(/* @vite-ignore */ `./main.tsx?${copy}`);

afterEach(() => {
  document.body.replaceChildren();
});

test('the page is rendered into the element with id root', async () => {
  const root = document.createElement('div');
  root.id = 'root';
  document.body.append(root);
  // The test page has an address of its own.
  window.history.replaceState(null, '', '/');

  await runMain('with-root');

  await expect.element(page.getByRole('heading', { level: 1 })).toHaveTextContent('Our Lady of Mt. Carmel Parish');
  expect(root.querySelector('h1')).not.toBeNull();
  // A second one would keep listening to Back and Forward.
  expect(made.routers).toBe(1);
});

test('a clear error is thrown when the element with id root is missing', async () => {
  await expect(runMain('without-root')).rejects.toThrow('The page has no element with id "root".');
});

import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { pageFileAt } from './pageFiles';
import { PageLink } from './PageLink';

// A stand-in for the file of each page.
const load = vi.hoisted(() => vi.fn<() => Promise<unknown>>());
vi.mock('./pageFiles', () => ({ pageFileAt: vi.fn<() => typeof load>(() => load) }));

const focused = vi.fn<() => void>();

beforeEach(() => {
  load.mockReset().mockResolvedValue(undefined);
  vi.mocked(pageFileAt).mockClear();
});
afterEach(() => {
  Reflect.deleteProperty(navigator, 'connection');
});

async function open(address = '/') {
  const links = (
    <>
      {/* The mouse rests here, away from the links. */}
      <p style={{ height: 200 }}>Rest</p>
      <PageLink to="/">Home</PageLink>{' '}
      <PageLink to="/news" onFocus={focused}>
        News
      </PageLink>
    </>
  );
  const router = createMemoryRouter([{ path: '*', element: links }], { initialEntries: [address] });
  const screen = await render(<RouterProvider router={router} />);
  await userEvent.hover(screen.getByText('Rest'));
  load.mockClear();
  vi.mocked(pageFileAt).mockClear();
  return {
    screen,
    router,
    home: screen.getByRole('link', { name: 'Home' }),
    news: screen.getByRole('link', { name: 'News' }),
  };
}

type Link = Awaited<ReturnType<typeof open>>['news'];

function focusOn(link: Link) {
  const element = link.element();
  if (element instanceof HTMLElement) element.focus();
}

const ways: [string, (link: Link) => unknown][] = [
  ['the pointer over it', (link) => link.hover()],
  ['focus on it', focusOn],
  ['a touch of it', (link) => link.element().dispatchEvent(new TouchEvent('touchstart', { bubbles: true }))],
];

for (const [way, reach] of ways) {
  test(`${way} starts the load of its page once, before any click`, async () => {
    const app = await open();
    expect(load).not.toHaveBeenCalled();

    await reach(app.news);

    await expect.poll(() => load.mock.calls.length).toBe(1);
    expect(pageFileAt).toHaveBeenCalledWith('/news');
    expect(app.router.state.location.pathname).toBe('/');
  });
}

test("a caller's own handler still runs", async () => {
  focused.mockClear();
  const app = await open();

  focusOn(app.news);

  expect(focused).toHaveBeenCalledOnce();
  expect(load).toHaveBeenCalledOnce();
});

const sparing: [string, object][] = [
  ['data saver on', { saveData: true, effectiveType: '4g' }],
  ['a slow-2g connection', { effectiveType: 'slow-2g' }],
  ['a 2g connection', { effectiveType: '2g' }],
];

for (const [name, connection] of sparing) {
  test(`with ${name}, nothing loads early`, async () => {
    Object.defineProperty(navigator, 'connection', { configurable: true, value: connection });
    const app = await open();

    await app.news.hover();
    focusOn(app.home);

    expect(load).not.toHaveBeenCalled();
  });
}

const spending: [string, object | undefined][] = [
  ['a 3g connection', { saveData: false, effectiveType: '3g' }],
  ['a browser that reports nothing', undefined],
];

for (const [name, connection] of spending) {
  test(`with ${name}, a page loads early`, async () => {
    Object.defineProperty(navigator, 'connection', { configurable: true, value: connection });
    const app = await open();

    focusOn(app.news);

    expect(load).toHaveBeenCalledOnce();
  });
}

// The console rule of the test setup fails this test when anything is written.
test('a failed early load shows nothing and writes nothing', async () => {
  const app = await open();
  load.mockRejectedValue(new Error('gone'));

  focusOn(app.news);
  await new Promise((done) => setTimeout(done, 50));

  expect(load).toHaveBeenCalledOnce();
  expect(app.screen.container.textContent).toBe('RestHome News');
});

test('the link of the open page is marked, and no other', async () => {
  const app = await open('/news');

  await expect.element(app.news).toHaveAttribute('aria-current', 'page');
  await expect.element(app.home).not.toHaveAttribute('aria-current');
});

test('a click opens the page inside the app', async () => {
  const app = await open();

  await app.news.click();

  await expect.poll(() => app.router.state.location.pathname).toBe('/news');
  await expect.element(app.news).toHaveAttribute('aria-current', 'page');
});

// Checked by the type check: each line below must be refused.
export const outside = [
  // @ts-expect-error an address with a scheme
  <PageLink key="scheme" to="https://example.com/news" />,
  // @ts-expect-error an address of another host
  <PageLink key="host" to="//example.com/news" />,
  // @ts-expect-error an address that depends on where the reader is
  <PageLink key="relative" to="news" />,
];

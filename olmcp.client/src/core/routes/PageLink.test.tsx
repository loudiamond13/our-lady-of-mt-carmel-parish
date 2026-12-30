import { QueryClientProvider, useQuery } from '@tanstack/react-query';
import { createMemoryRouter, Outlet } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { queryClient, readEarly, type ReadingQuery } from '@/core/api/queryClient';

import { pageFileAt } from './pageFiles';
import { PageLink } from './PageLink';

// A stand-in for the file of each page.
const load = vi.hoisted(() => vi.fn<() => Promise<unknown>>());
vi.mock('./pageFiles', () => ({ pageFileAt: vi.fn<() => typeof load>(() => load) }));

const focused = vi.fn<() => void>();

// A stand-in for a service that only reads, and the page that shows what it gives.
const read = vi.fn<() => Promise<string>>();
const latest: ReadingQuery<string> = { queryKey: ['stand-in news'], queryFn: read, staleTime: 60_000 };

function NewsPage() {
  const { data, status } = useQuery(latest);
  if (status === 'pending') return <p>Reading</p>;
  return <p>{status === 'error' ? 'Could not read' : `News: ${data}`}</p>;
}

beforeEach(() => {
  load.mockReset().mockResolvedValue(undefined);
  vi.mocked(pageFileAt).mockClear();
  read.mockReset().mockResolvedValue('first');
});
afterEach(() => {
  Reflect.deleteProperty(navigator, 'connection');
  queryClient.clear();
});

const pagesReading = () => queryClient.getQueryCache().find({ queryKey: latest.queryKey })?.getObserversCount();

async function open(address = '/', reads: ReadingQuery = latest) {
  const links = (
    <>
      {/* The mouse rests here, away from the links. */}
      <p style={{ height: 200 }}>Rest</p>
      <PageLink to="/">Home</PageLink>{' '}
      <PageLink to="/news" onFocus={focused} reads={reads}>
        News
      </PageLink>
      <Outlet />
    </>
  );
  const pages = [
    { path: 'news', element: <NewsPage /> },
    { path: '*', element: null },
  ];
  const router = createMemoryRouter([{ path: '/', element: links, children: pages }], { initialEntries: [address] });
  const screen = await render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  await userEvent.hover(screen.getByText('Rest'));
  // The mouse may have been where a link appeared, so what that started is dropped.
  load.mockClear();
  read.mockClear();
  queryClient.removeQueries({ type: 'inactive' });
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
    expect(read).not.toHaveBeenCalled();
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

// A read that starts later and is done. One that started before it would have been asked for by then.
async function aLaterRead() {
  const later: ReadingQuery<string> = { queryKey: ['a later read'], queryFn: () => Promise.resolve('there') };
  readEarly(later);
  await expect.poll(() => queryClient.getQueryData(later.queryKey)).toBe('there');
}

// The console rule of the test setup fails this test when anything is written.
test('a failed early load shows nothing and writes nothing', async () => {
  const app = await open();
  // A plain function: a stand-in of Vitest would catch the failure itself.
  let asked = 0;
  vi.mocked(pageFileAt).mockReturnValueOnce(() => {
    asked += 1;
    return Promise.reject(new Error('gone'));
  });

  focusOn(app.news);
  await aLaterRead();

  expect(asked).toBe(1);
  expect(app.screen.container.textContent).toBe('RestHome News');
});

for (const [way, reach] of ways) {
  test(`${way} starts the read of its page's data once, before any click`, async () => {
    const app = await open();
    expect(read).not.toHaveBeenCalled();

    await reach(app.news);

    await expect.poll(() => queryClient.getQueryData(latest.queryKey)).toBe('first');
    expect(read).toHaveBeenCalledOnce();
    expect(app.router.state.location.pathname).toBe('/');
  });
}

test('a link with nothing to read reads nothing', async () => {
  const app = await open();

  focusOn(app.home);

  expect(read).not.toHaveBeenCalled();
});

test('the page shows what was read early, and reads nothing again', async () => {
  const app = await open();
  focusOn(app.news);
  await expect.poll(() => queryClient.getQueryData(latest.queryKey)).toBe('first');

  await app.news.click();

  await expect.element(app.screen.getByText('News: first')).toBeVisible();
  expect(read).toHaveBeenCalledOnce();
});

// The console rule of the test setup fails this test when anything is written.
test('a failed early read shows nothing, and the page after it reads for itself', async () => {
  const app = await open();
  read.mockRejectedValueOnce(new Error('gone'));
  focusOn(app.news);
  // A failed early read is taken out again.
  await expect.poll(() => queryClient.getQueryState(latest.queryKey)).toBeUndefined();
  expect(app.screen.container.textContent).toBe('RestHome News');
  expect(read).toHaveBeenCalledOnce();

  await app.news.click();

  await expect.element(app.screen.getByText('News: first')).toBeVisible();
  expect(read).toHaveBeenCalledTimes(2);
});

test('a failed early read keeps what was read before', async () => {
  const old: ReadingQuery<string> = { queryKey: latest.queryKey, queryFn: read };
  const app = await open('/', old);
  focusOn(app.news);
  await expect.poll(() => queryClient.getQueryData(old.queryKey)).toBe('first');
  read.mockRejectedValueOnce(new Error('gone'));

  focusOn(app.home);
  focusOn(app.news);
  await expect.poll(() => queryClient.getQueryState(old.queryKey)?.status).toBe('error');

  expect(read).toHaveBeenCalledTimes(2);
  expect(queryClient.getQueryData(old.queryKey)).toBe('first');
});

// D-266: a pointer passing over a link is not a press.
test('a link does not read again what the open page shows, also after a failure', async () => {
  read.mockRejectedValue(new Error('gone'));
  const app = await open('/news');
  await expect.element(app.screen.getByText('Could not read')).toBeVisible();

  focusOn(app.news);
  await aLaterRead();

  expect(read).not.toHaveBeenCalled();
  await expect.element(app.screen.getByText('Could not read')).toBeVisible();
});

test('a page that waits for an early read shows its failure, and reads once', async () => {
  const fail = vi.fn<(cause: Error) => void>();
  read.mockImplementation(() => new Promise((_, reject) => fail.mockImplementation(reject)));
  const app = await open();
  focusOn(app.news);
  await app.news.click();
  await expect.element(app.screen.getByText('Reading')).toBeVisible();
  // The page joins the read a moment after it is drawn.
  await expect.poll(pagesReading).toBe(1);

  fail(new Error('gone'));

  await expect.element(app.screen.getByText('Could not read')).toBeVisible();
  await aLaterRead();
  expect(read).toHaveBeenCalledOnce();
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

// Services the type check must refuse: the first changes data, the others use what D-322 does not allow.
const save = { mutationFn: () => Promise.resolve() };
const keyedSave = { ...latest, ...save };
const selecting = { queryKey: latest.queryKey, queryFn: read, select: (data: string) => data.length };
const filled = { queryKey: latest.queryKey, queryFn: read, initialData: 'made up' };
const post = () => Promise.resolve('sent');

export const notReading = [
  // @ts-expect-error a service that changes data
  <PageLink key="save" to="/news" reads={save} />,
  // @ts-expect-error a service that changes data, with a key
  <PageLink key="keyed" to="/news" reads={keyedSave} />,
  // @ts-expect-error a bare call, which could send anything
  <PageLink key="call" to="/news" reads={post} />,
  // @ts-expect-error D-322: no `select`
  <PageLink key="select" to="/news" reads={selecting} />,
  // @ts-expect-error D-322: no `initialData`
  <PageLink key="initial" to="/news" reads={filled} />,
];

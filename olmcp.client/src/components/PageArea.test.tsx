import '../index.css';

import { useRef } from 'react';
import { createMemoryRouter, Outlet, useRevalidator } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { forgetVisit, useArrival } from '@/hooks/useArrival';
import PublicLayout from '@/layouts/PublicLayout';

import { Announcer, announce } from './Announcer';
import { PageArea } from './PageArea';
import { PageHeading } from './PageHeading';
import { mainId } from './SkipLink';

beforeEach(() => {
  forgetVisit();
  announce('');
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
});

afterEach(() => {
  vi.useRealTimers();
});

function Page({ name }: { name: string }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useArrival(`${name} title`, heading);
  return <PageHeading ref={heading}>{name}</PageHeading>;
}

// A page whose file the test hands over.
function slowPage(name: string) {
  let done: (() => void) | undefined;
  let loads = 0;
  return {
    route: {
      path: `/${name.toLowerCase()}`,
      element: <Page name={name} />,
      loader: () => {
        loads += 1;
        return new Promise<null>((resolve) => (done = () => resolve(null)));
      },
    },
    arrive: () => done?.(),
    loads: () => loads,
  };
}

// The shapes name the address they stand for.
const shapesFor = (address: string) => (address === '/elsewhere' ? null : <p data-shapes>{address}</p>);

function Layout() {
  const { revalidate } = useRevalidator();
  return (
    <>
      <header>
        <button type="button" onClick={() => void revalidate()}>
          Again
        </button>
      </header>
      <PageArea skeletonFor={shapesFor} className="grow" outletContext="handed down" />
      <Announcer />
    </>
  );
}

// Every line that was read out, in order.
function listen() {
  const said: string[] = [];
  const line = document.querySelector('output')!;
  new MutationObserver((changes) => {
    for (const node of changes.flatMap((change) => [...change.addedNodes])) said.push(node.textContent ?? '');
  }).observe(line, { childList: true, subtree: true });
  return said;
}

async function open() {
  const news = slowPage('News');
  const about = slowPage('About');
  const elsewhere = slowPage('Elsewhere');
  const router = createMemoryRouter([
    {
      Component: Layout,
      children: [{ path: '/', element: <Page name="Home" /> }, news.route, about.route, elsewhere.route],
    },
  ]);
  const screen = await render(<RouterProvider router={router} />);
  const main = screen.getByRole('main').element();
  const shapes = () => [...main.querySelectorAll<HTMLElement>('[data-shapes]')].map((found) => found.textContent);
  const heading = (name: string) => screen.getByRole('heading', { level: 1, name });
  await expect.element(heading('Home')).toBeVisible();
  return { screen, router, main, shapes, heading, news, about, elsewhere, said: listen() };
}

// Two frames: React and the router end what they started. Vitest's own polling moves a faked clock, so the
// checks between the steps of the clock read the page at once.
const settle = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));

// Settled first, so that the clock moves only after the wait has started.
const after = async (ms: number) => {
  await settle();
  await vi.advanceTimersByTimeAsync(ms);
  await settle();
};

test('the page area is the main area, with its id, its classes and no busy mark', async () => {
  const app = await open();

  expect(app.main.id).toBe(mainId);
  expect(app.main.getAttribute('tabindex')).toBe('-1');
  expect(app.main.className).toBe('grow');
  expect(app.main.hasAttribute('aria-busy')).toBe(false);
});

test('a page that comes before 200 ms shows no shapes and says nothing', async () => {
  const app = await open();

  void app.router.navigate('/news');
  await after(199);
  expect(app.shapes()).toEqual([]);
  await settle();
  expect(app.heading('Home').query()).not.toBeNull();
  app.news.arrive();

  await settle();
  expect(document.activeElement).toBe(app.heading('News').element());
  await after(500);
  expect(app.shapes()).toEqual([]);
  expect(app.said).toEqual([]);
});

test('at 200 ms the shapes of the page show, busy, and "Loading." is said once', async () => {
  const app = await open();

  void app.router.navigate('/news');
  await after(199);
  expect(app.main.getAttribute('aria-busy')).toBe('true');
  await after(1);

  expect(app.shapes()).toEqual(['/news']);
  expect(app.heading('Home').query()).toBeNull();
  expect(app.said).toEqual(['Loading.']);
  await after(5000);
  expect(app.said).toEqual(['Loading.']);
});

test('nothing is put between the main area and the open page', async () => {
  const app = await open();

  expect(app.heading('Home').element().parentElement).toBe(app.main);
});

test('the shapes are hidden from screen readers, and the old page is not on screen', async () => {
  const app = await open();

  void app.router.navigate('/news');
  await after(200);

  const shapes = app.main.querySelector('[data-shapes]')!;
  expect(shapes.closest('[aria-hidden="true"]')).not.toBeNull();
  expect(app.main.querySelector('h1')!.checkVisibility()).toBe(false);
});

test('the page takes the place of the shapes, with focus on its heading', async () => {
  const app = await open();
  void app.router.navigate('/news');
  await after(200);

  app.news.arrive();

  await settle();
  expect(document.activeElement).toBe(app.heading('News').element());
  expect(app.shapes()).toEqual([]);
  expect(app.main.hasAttribute('aria-busy')).toBe(false);
  expect(document.title).toBe('News title');
});

test('another link while one page loads shows the newest shapes, and only that page opens', async () => {
  const app = await open();
  void app.router.navigate('/news');
  await after(200);

  void app.router.navigate('/about');
  await after(0);
  expect(app.shapes()).toEqual(['/about']);
  app.news.arrive();
  await after(1000);
  expect(app.heading('News').query()).toBeNull();
  app.about.arrive();

  await settle();
  expect(document.activeElement).toBe(app.heading('About').element());
  expect(app.said).toEqual(['Loading.']);
});

test('once the page is there, the hidden line no longer says "Loading."', async () => {
  const app = await open();
  const line = app.screen.getByRole('status').element();
  void app.router.navigate('/news');
  await after(200);
  expect(line.textContent).toBe('Loading.');

  app.news.arrive();
  await settle();

  expect(app.heading('News').query()).not.toBeNull();
  expect(line.textContent).toBe('');
});

test('the next wait says "Loading." again', async () => {
  const app = await open();
  void app.router.navigate('/news');
  await after(200);
  app.news.arrive();
  await settle();
  expect(app.heading('News').query()).not.toBeNull();

  void app.router.navigate('/about');
  await after(200);

  expect(app.shapes()).toEqual(['/about']);
  expect(app.said).toEqual(['Loading.', 'Loading.']);
});

test('the address of the shapes is read as the router reads it', async () => {
  const app = await open();

  void app.router.navigate('/News/');
  await after(200);

  expect(app.shapes()).toEqual(['/news']);
});

test('where the layout has no shapes, the present page stays, busy, and "Loading." is said', async () => {
  const app = await open();

  void app.router.navigate('/elsewhere');
  await after(200);

  await settle();
  expect(app.heading('Home').query()).not.toBeNull();
  expect(app.main.getAttribute('aria-busy')).toBe('true');
  expect(app.said).toEqual(['Loading.']);
});

// "Try again" of a load error loads the open address once more.
test('loading the open page again shows its shapes after 200 ms', async () => {
  const app = await open();
  void app.router.navigate('/news');
  app.news.arrive();
  await settle();
  expect(app.heading('News').query()).not.toBeNull();

  // Pressed in the page itself: Vitest moves a faked clock while its own click is under way.
  document.querySelector('button')!.click();
  await settle();
  expect(app.news.loads()).toBe(2);
  await after(199);
  expect(app.shapes()).toEqual([]);
  await after(1);

  expect(app.shapes()).toEqual(['/news']);
  app.news.arrive();
  await settle();
  expect(app.heading('News').query()).not.toBeNull();
  expect(app.shapes()).toEqual([]);
});

test('the header, menu and footer are the same elements before, during and after', async () => {
  await page.viewport(390, 844);
  let done: (() => void) | undefined;
  const router = createMemoryRouter([
    {
      Component: () => (
        <>
          <Outlet />
          <Announcer />
        </>
      ),
      children: [
        {
          Component: PublicLayout,
          children: [
            { path: '/', element: <p>The first page</p> },
            {
              path: '/news',
              element: <p>The next page</p>,
              loader: () => new Promise<null>((resolve) => (done = () => resolve(null))),
            },
          ],
        },
      ],
    },
  ]);
  const screen = await render(<RouterProvider router={router} />);
  const shell = () => [
    screen.getByRole('banner').element(),
    screen.getByRole('navigation', { name: 'Sections' }).element(),
    screen.getByRole('contentinfo').element(),
    screen.getByRole('main').element(),
  ];
  const before = shell();

  void router.navigate('/news');
  // This whole layout can need more than two frames to start its wait, and polling moves the faked clock.
  const main = screen.getByRole('main').element();
  await expect.poll(() => main.querySelector('.animate-skeleton'), { timeout: 10_000 }).not.toBeNull();
  expect(shell()).toEqual(before);
  done?.();

  await expect.element(screen.getByText('The next page')).toBeVisible();
  expect(shell().every((element, at) => element === before[at])).toBe(true);
});

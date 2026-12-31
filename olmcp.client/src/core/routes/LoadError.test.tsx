import '../../index.css';

import axe from 'axe-core';
import { StrictMode, useRef, type ComponentType } from 'react';
import { createBrowserRouter, Outlet, type RouteObject } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { announce } from '@/components/Announcer';
import { PageHeading } from '@/components/PageHeading';
import { forgetVisit, useArrival } from '@/hooks/useArrival';
import PublicLayout from '@/layouts/PublicLayout';
import RootLayout from '@/layouts/RootLayout';

import { AdminLoadError } from './AdminLoadError';
import { lazyPage } from './lazyPage';
import LoadError, { forgetTry, untilTryIsDrawn } from './LoadError';
import { openFresh } from './openFresh';

// The real one leaves the page, which a test cannot do.
vi.mock('./openFresh', () => ({ openFresh: vi.fn<() => void>() }));

const couldNotLoad = 'This page could not load.';
const checkAndTry = 'Check your connection and try again.';
// The home link of the header, at the phone width these tests run at.
const homeLinkName = 'Our Lady of Mt. Carmel';

function Page({ name }: { name: string }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useArrival(`${name} | Parish`, heading);
  return <PageHeading ref={heading}>{name}</PageHeading>;
}
const News = () => <Page name="News" />;

// Stand-ins for the two page files.
const news = vi.fn<() => Promise<ComponentType>>();
const about = vi.fn<() => Promise<ComponentType>>();
const adminLayout = vi.fn<() => Promise<ComponentType>>();
const massSchedule = vi.fn<() => Promise<ComponentType>>();
const realAdminLayout = async () => (await import('@/layouts/AdminLayout')).default;
const fails = () => Promise.reject(new Error('a detail that no visitor reads'));

let drawnWrong = false;
function Contact() {
  if (drawnWrong) throw new Error('a detail that no visitor reads');
  return <Page name="Contact" />;
}

const LoadedLayout = () => (
  <main>
    <Outlet />
  </main>
);

const onPage = (name: string) => ({ errorElement: <LoadError title={`${name} | Parish`} /> });
const routes: RouteObject[] = [
  {
    Component: RootLayout,
    HydrateFallback: () => null,
    children: [
      {
        Component: PublicLayout,
        children: [
          { path: '/', element: <Page name="Home" /> },
          { path: '/news', ...lazyPage(news), ...onPage('News') },
          { path: '/about', ...lazyPage(about), ...onPage('About') },
          { path: '/contact', ...lazyPage(() => Promise.resolve(Contact)), ...onPage('Contact') },
        ],
      },
      // As the admin portal: the layout around the page is loaded on demand too.
      {
        ...lazyPage(() => Promise.resolve(LoadedLayout)),
        children: [{ path: '/about-loaded', ...lazyPage(about), errorElement: <LoadError /> }],
      },
      // The admin portal, with its real layout, as the router has it.
      {
        ...lazyPage(adminLayout),
        errorElement: (
          <AdminLoadError>
            <LoadError />
          </AdminLoadError>
        ),
        children: [
          { path: '/admin', element: <Page name="Dashboard" />, errorElement: <LoadError /> },
          { path: '/admin/mass-schedule', ...lazyPage(massSchedule), errorElement: <LoadError /> },
        ],
      },
    ],
  },
];

beforeEach(() => {
  forgetVisit();
  forgetTry();
  announce('');
  drawnWrong = false;
  document.title = 'Before the first page';
  news.mockReset();
  about.mockReset();
  massSchedule.mockReset();
  adminLayout.mockReset();
  adminLayout.mockImplementation(realAdminLayout);
  vi.mocked(openFresh).mockReset();
});
afterEach(() => {
  vi.useRealTimers();
  // The connection, also after a test that failed.
  vi.restoreAllMocks();
});

async function open(address: string, { strict = true } = {}) {
  window.history.replaceState(null, '', address);
  const router = createBrowserRouter(routes);
  const app = <RouterProvider router={router} />;
  const screen = await render(strict ? <StrictMode>{app}</StrictMode> : app);
  const main = screen.getByRole('main');
  return {
    screen,
    router,
    main,
    heading: (name: string) => main.getByRole('heading', { level: 1, name, exact: true }),
    tryAgain: main.getByRole('button', { name: 'Try again' }),
    readOut: screen.getByRole('status'),
  };
}

test('the message stands in the page area, under the same header, and its links work', async () => {
  news.mockImplementation(fails);
  const app = await open('/');
  await expect.element(app.heading('Home')).toBeVisible();
  const header = app.screen.getByRole('banner').element();

  await app.router.navigate('/news');

  await expect.element(app.heading(couldNotLoad)).toBeVisible();
  await expect.element(app.main.getByText(checkAndTry)).toBeVisible();
  await expect.element(app.tryAgain).toBeVisible();
  expect(app.screen.getByRole('banner').element()).toBe(header);
  await expect.poll(() => document.title).toBe('News | Parish');
  expect(document.body.textContent).not.toContain('detail');

  await app.screen.getByRole('banner').getByRole('link', { name: homeLinkName }).click();
  await expect.element(app.heading('Home')).toHaveFocus();
});

test('on the first page too, focus goes to the heading and the rest of the message is read out once', async () => {
  news.mockImplementation(fails);
  const app = await open('/news', { strict: false });

  await expect.element(app.heading(couldNotLoad)).toHaveFocus();
  await expect.element(app.readOut).toHaveTextContent(checkAndTry);

  // The focus reads the heading, so the line does not say it again.
  expect(app.readOut.element().textContent).toBe(checkAndTry);
  expect(document.title).toBe('News | Parish');
});

test('one press tries the page once, and the button is busy until the answer', async () => {
  const waiting: ((page: ComponentType) => void)[] = [];
  news.mockImplementationOnce(fails);
  news.mockImplementationOnce(() => new Promise((done) => waiting.push(done)));
  const app = await open('/news');
  await expect.element(app.tryAgain).toBeVisible();

  await app.tryAgain.click();

  await expect.element(app.tryAgain).toHaveAttribute('aria-busy', 'true');
  // A click from code: the test's own click waits for a button that takes presses.
  app.tryAgain.element().dispatchEvent(new MouseEvent('click', { bubbles: true }));
  expect(news).toHaveBeenCalledTimes(2);

  waiting[0]?.(News);
  await expect.element(app.heading('News')).toHaveFocus();
  expect(document.title).toBe('News | Parish');
  expect(news).toHaveBeenCalledTimes(2);
  expect(openFresh).not.toHaveBeenCalled();
});

test('when the one more try fails too, the page is opened fresh from the server', async () => {
  news.mockImplementation(fails);
  const app = await open('/news');
  await expect.element(app.tryAgain).toBeVisible();
  expect(openFresh).not.toHaveBeenCalled();

  await app.tryAgain.click();

  await expect.poll(() => vi.mocked(openFresh).mock.calls.length).toBe(1);
  expect(news).toHaveBeenCalledTimes(2);
  expect(window.location.pathname).toBe('/news');
  await expect.element(app.heading(couldNotLoad)).toHaveFocus();
});

// D-366: the browser would show its own page, without the header and the button.
test('without a connection a second failure shows the message again, and a press with one goes on', async () => {
  const connection = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
  news.mockImplementation(fails);
  const app = await open('/news', { strict: false });
  await expect.element(app.heading(couldNotLoad)).toHaveFocus();

  for (const times of [2, 3]) {
    announce('');
    await app.tryAgain.click();

    await expect.poll(() => news.mock.calls.length).toBe(times);
    await expect.element(app.heading(couldNotLoad)).toHaveFocus();
    await expect.element(app.readOut).toHaveTextContent(checkAndTry);
    await expect.element(app.tryAgain).not.toHaveAttribute('aria-busy');
  }
  expect(openFresh).not.toHaveBeenCalled();

  // The connection is back, and the page's file still fails.
  connection.mockReturnValue(true);
  await app.tryAgain.click();
  await expect.poll(() => vi.mocked(openFresh).mock.calls.length).toBe(1);
});

// The "Skip to main content" link and a shared link can leave a "#" part, and the router then reads a try as a jump.
test('at an address with a "#" part, "Try again" still tries once more', async () => {
  news.mockImplementationOnce(fails);
  news.mockImplementation(() => Promise.resolve(News));
  const app = await open('/news?page=2#main');
  await expect.element(app.tryAgain).toBeVisible();

  await app.tryAgain.click();

  await expect.element(app.heading('News')).toHaveFocus();
  expect(news).toHaveBeenCalledTimes(2);
  expect(window.location.pathname + window.location.search).toBe('/news?page=2');
  expect(openFresh).not.toHaveBeenCalled();
});

test('at such an address too, a second failure opens the page fresh', async () => {
  news.mockImplementation(fails);
  const app = await open('/news#main');
  await expect.element(app.tryAgain).toBeVisible();

  await app.tryAgain.click();

  await expect.poll(() => vi.mocked(openFresh).mock.calls.length).toBe(1);
  expect(news).toHaveBeenCalledTimes(2);
});

test('a jump within the page keeps the message and tries nothing', async () => {
  news.mockImplementation(fails);
  const app = await open('/news');
  await expect.element(app.heading(couldNotLoad)).toBeVisible();

  await app.router.navigate('/news#main');

  await expect.element(app.heading(couldNotLoad)).toBeVisible();
  await expect.element(app.tryAgain).toBeVisible();
  expect(news).toHaveBeenCalledOnce();
  expect(openFresh).not.toHaveBeenCalled();
});

test('a page that works in between sets this back', async () => {
  news.mockImplementationOnce(fails);
  news.mockImplementation(() => Promise.resolve(News));
  about.mockImplementation(fails);
  const app = await open('/news');
  await app.tryAgain.click();
  await expect.element(app.heading('News')).toBeVisible();

  await app.router.navigate('/about');

  await expect.element(app.heading(couldNotLoad)).toHaveFocus();
  expect(document.title).toBe('About | Parish');
  expect(openFresh).not.toHaveBeenCalled();
});

test('another page that fails after a link is no second try', async () => {
  news.mockImplementation(fails);
  about.mockImplementation(fails);
  const app = await open('/news');
  await expect.element(app.heading(couldNotLoad)).toHaveFocus();
  app.tryAgain.element().focus();

  await app.router.navigate('/about');

  await expect.element(app.heading(couldNotLoad)).toHaveFocus();
  await expect.element(app.readOut).toHaveTextContent(checkAndTry);
  expect(document.title).toBe('About | Parish');
  expect(about).toHaveBeenCalledOnce();
  expect(openFresh).not.toHaveBeenCalled();
});

test('after 15 seconds without an answer the message shows, and nothing is tried by itself', async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  news.mockImplementation(() => new Promise(() => {}));
  const app = await open('/');
  void app.router.navigate('/news');

  await vi.advanceTimersByTimeAsync(14_999);
  expect(app.screen.container.textContent).not.toContain(couldNotLoad);
  await vi.advanceTimersByTimeAsync(1);
  await vi.advanceTimersByTimeAsync(120_000);
  vi.useRealTimers();

  await expect.element(app.heading(couldNotLoad)).toBeVisible();
  expect(news).toHaveBeenCalledOnce();
  expect(openFresh).not.toHaveBeenCalled();
});

// React and the router both write such an error to the console, which other tests do not allow.
const quietConsole = () => vi.spyOn(console, 'error').mockImplementation(() => {});

test('a page that breaks while it is drawn shows the same message, and "Try again" draws it once more', async () => {
  const written = quietConsole();
  drawnWrong = true;
  const app = await open('/contact');
  await expect.element(app.heading(couldNotLoad)).toHaveFocus();
  expect(document.title).toBe('Contact | Parish');
  expect(document.body.textContent).not.toContain('detail');

  drawnWrong = false;
  await app.tryAgain.click();

  await expect.element(app.heading('Contact')).toHaveFocus();
  expect(openFresh).not.toHaveBeenCalled();
  expect(written).toHaveBeenCalled();
  written.mockRestore();
});

test('a page that breaks again is opened fresh from the server', async () => {
  const written = quietConsole();
  drawnWrong = true;
  const app = await open('/contact');
  await expect.element(app.heading(couldNotLoad)).toBeVisible();

  await app.tryAgain.click();

  await expect.poll(() => vi.mocked(openFresh).mock.calls.length).toBe(1);
  written.mockRestore();
});

test('axe finds nothing on the message', async () => {
  news.mockImplementation(fails);
  const app = await open('/news');
  await expect.element(app.heading(couldNotLoad)).toBeVisible();

  const { violations } = await axe.run(document.body);

  expect(violations.map((violation) => violation.id)).toEqual([]);
});

// A real file takes a while to fail, and the router draws the layout again in between.
test('under a layout that is loaded too, a second failure opens the page fresh', async () => {
  const failLater: ((reason: Error) => void)[] = [];
  about.mockImplementationOnce(fails);
  about.mockImplementationOnce(() => new Promise((_done, reject) => failLater.push(reject)));
  const app = await open('/about-loaded');
  await expect.element(app.heading(couldNotLoad)).toBeVisible();

  await app.tryAgain.click();
  await expect.poll(() => failLater.length).toBe(1);
  await untilTryIsDrawn();
  failLater[0]!(new Error('gone'));

  await expect.poll(() => vi.mocked(openFresh).mock.calls.length).toBe(1);
});

test('without a title of its own, the message leaves the title of the tab', async () => {
  about.mockImplementation(fails);
  const app = await open('/about-loaded');

  await expect.element(app.heading(couldNotLoad)).toHaveFocus();
  expect(document.title).toBe('Before the first page');
});

// The words stand in a white panel, and on a phone the heading stands on the navy of the header.
test.for([390, 834, 1440])(
  'in the admin portal at %i px the message stands in a panel, and the menu stays',
  async (width) => {
    await page.viewport(width, 900);
    massSchedule.mockImplementation(fails);
    // Without StrictMode, which runs the effects of a new part twice and so would read the line out twice.
    const app = await open('/admin', { strict: false });
    await expect.element(app.heading('Dashboard')).toBeVisible();
    const header = app.screen.getByRole('banner').element();

    await app.router.navigate('/admin/mass-schedule');

    await expect.element(app.heading(couldNotLoad)).toHaveFocus();
    await expect.element(app.readOut).toHaveTextContent(checkAndTry);
    const heading = app.heading(couldNotLoad).element();
    const panel = app.main.getByText(checkAndTry).element().parentElement!;
    expect(getComputedStyle(panel).backgroundColor).toBe('rgb(255, 255, 255)');
    expect(panel.contains(app.tryAgain.element())).toBe(true);
    expect(getComputedStyle(heading).fontSize).toBe('34px');
    expect(getComputedStyle(heading.parentElement!).backgroundColor).toBe(
      width < 768 ? 'rgb(11, 27, 69)' : 'rgba(0, 0, 0, 0)',
    );
    expect(app.screen.getByRole('banner').element()).toBe(header);
    // The tab has the name of the page that failed, not of the one before.
    await expect.poll(() => document.title).toBe('Mass Schedule | OLMC Admin');
    await page.viewport(414, 896);
  },
);

test('in the admin portal the menu still works, and the other page shows', async () => {
  await page.viewport(834, 900);
  massSchedule.mockImplementation(fails);
  const app = await open('/admin/mass-schedule');
  await expect.element(app.heading(couldNotLoad)).toBeVisible();

  await app.screen.getByRole('navigation', { name: 'Admin' }).getByRole('link', { name: 'Home, Dashboard' }).click();

  await expect.element(app.heading('Dashboard')).toHaveFocus();
  expect(openFresh).not.toHaveBeenCalled();
  await page.viewport(414, 896);
});

test('in the admin portal "Try again" tries once more, and a second failure opens the page fresh', async () => {
  massSchedule.mockImplementation(fails);
  const app = await open('/admin/mass-schedule');
  await expect.element(app.tryAgain).toBeVisible();

  await app.tryAgain.click();

  await expect.poll(() => vi.mocked(openFresh).mock.calls.length).toBe(1);
  expect(massSchedule).toHaveBeenCalledTimes(2);
});

test('when the admin layout cannot load, the message stands alone, and "Try again" works', async () => {
  adminLayout.mockImplementationOnce(fails);
  massSchedule.mockImplementation(() => Promise.resolve(News));
  const app = await open('/admin/mass-schedule');

  await expect.element(app.heading(couldNotLoad)).toHaveFocus();
  await expect.element(app.screen.getByRole('banner')).not.toBeInTheDocument();
  await app.tryAgain.click();

  await expect.element(app.heading('News')).toBeVisible();
  await expect.element(app.screen.getByRole('banner')).toBeInTheDocument();
  expect(openFresh).not.toHaveBeenCalled();
});

test('when the admin layout cannot load, "Try again" shows the menu shapes after 200 ms', async () => {
  adminLayout.mockImplementation(fails);
  const app = await open('/admin', { strict: false });
  await expect.element(app.heading(couldNotLoad)).toHaveFocus();
  let arrive: (() => void) | undefined;
  adminLayout.mockImplementation(async () => {
    await new Promise<void>((done) => (arrive = done));
    return realAdminLayout();
  });
  const shapes = () => app.screen.container.querySelectorAll('.animate-skeleton');
  const said: string[] = [];
  const listening = new MutationObserver((changes) => {
    for (const node of changes.flatMap((change) => [...change.addedNodes])) said.push(node.textContent ?? '');
  });
  listening.observe(document.body, { childList: true, subtree: true });
  const pressed = performance.now();

  await app.tryAgain.click();

  await expect.poll(() => shapes().length).toBeGreaterThan(0);
  expect(performance.now() - pressed).toBeGreaterThanOrEqual(200);
  expect(app.screen.getByRole('main').element().getAttribute('aria-busy')).toBe('true');
  await expect.element(app.screen.getByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
  // The words come just after the shapes are drawn.
  await expect.poll(() => said).toContain('Loading.');
  expect(said.filter((words) => words === 'Loading.')).toHaveLength(1);
  listening.disconnect();
  arrive?.();
  await expect.element(app.heading('Dashboard')).toBeVisible();
  expect(shapes()).toHaveLength(0);
  // It is taken off just after the page shows.
  await expect.poll(() => app.readOut.element().textContent).toBe('');
});

test('without a connection the message of the admin portal comes back after the menu shapes', async () => {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
  adminLayout.mockImplementation(fails);
  const app = await open('/admin');
  await expect.element(app.tryAgain).toBeVisible();
  let failAgain: ((reason: Error) => void) | undefined;
  adminLayout.mockImplementation(() => new Promise((_, reject) => (failAgain = reject)));

  await app.tryAgain.click();

  await expect.poll(() => app.screen.container.querySelectorAll('.animate-skeleton').length).toBeGreaterThan(0);
  failAgain?.(new Error('again'));
  await expect.element(app.tryAgain).toBeVisible();
  await expect.element(app.heading(couldNotLoad)).toHaveFocus();
  await expect.element(app.readOut).toHaveTextContent(checkAndTry);
  expect(openFresh).not.toHaveBeenCalled();
});

test('when the admin layout fails again after "Try again", the page opens fresh', async () => {
  adminLayout.mockImplementation(fails);
  const app = await open('/admin');
  await expect.element(app.tryAgain).toBeVisible();
  let failAgain: ((reason: Error) => void) | undefined;
  adminLayout.mockImplementation(() => new Promise((_, reject) => (failAgain = reject)));

  await app.tryAgain.click();
  // The shapes stand in the place of the message by then.
  await expect.poll(() => app.screen.container.querySelectorAll('.animate-skeleton').length).toBeGreaterThan(0);
  failAgain?.(new Error('again'));

  await expect.poll(() => vi.mocked(openFresh).mock.calls.length).toBe(1);
});

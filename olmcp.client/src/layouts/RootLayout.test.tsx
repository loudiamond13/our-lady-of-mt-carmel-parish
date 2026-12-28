import '../index.css';

import { StrictMode, useRef } from 'react';
import { createBrowserRouter, Link, Outlet } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { beforeEach, expect, test } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { announce } from '@/components/Announcer';
import { PageHeading } from '@/components/PageHeading';
import { forgetVisit, useArrival } from '@/hooks/useArrival';

import RootLayout from './RootLayout';

let visit = 0;

beforeEach(async () => {
  forgetVisit();
  sessionStorage.clear();
  announce('');
  // Chrome alone also keeps the place of pages that are loaded. Off, as the router's part has it.
  window.history.scrollRestoration = 'manual';
  await page.viewport(400, 600);
  // A key of its own, so that no test meets the kept place of another.
  window.history.replaceState({ key: `visit-${++visit}`, idx: 0, usr: null }, '', '/');
  window.scrollTo(0, 0);
});

function Page({ name, height }: { name: string; height: number }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useArrival(`${name} | Parish`, heading);
  return (
    <>
      <PageHeading ref={heading}>{name}</PageHeading>
      <div style={{ height }} />
    </>
  );
}

// The links stay on the screen, so pressing one scrolls nothing by itself.
function Layout() {
  return (
    <>
      <nav style={{ position: 'fixed', right: 0, bottom: 0 }}>
        <Link to="/">Home link</Link> <Link to="/news">News link</Link> <Link to="/short">Short link</Link>
      </nav>
      <main>
        <Outlet />
      </main>
    </>
  );
}

// Loaded on demand, as the pages of the app are.
const stand = (path: string, name: string, height: number) => ({
  path,
  lazy: () => Promise.resolve({ Component: () => <Page name={name} height={height} /> }),
});

const routes = [
  {
    Component: RootLayout,
    HydrateFallback: () => null,
    children: [
      {
        Component: Layout,
        children: [stand('/', 'Home', 3000), stand('/news', 'News', 3000), stand('/short', 'Short', 0)],
      },
    ],
  },
];

async function open() {
  const screen = await render(
    <StrictMode>
      <RouterProvider router={createBrowserRouter(routes)} />
    </StrictMode>,
  );
  const heading = (name: string) => screen.getByRole('heading', { level: 1, name });
  await expect.element(heading('Home')).toBeVisible();
  return { screen, heading, follow: (name: string) => screen.getByRole('link', { name }).click() };
}

test('the first page of a visit is not scrolled and takes no focus', async () => {
  await open();

  await expect.poll(() => document.title).toBe('Home | Parish');
  expect(window.scrollY).toBe(0);
  expect(document.activeElement).toBe(document.body);
});

test('after a link the next page starts at the top, with focus on its heading', async () => {
  const app = await open();
  window.scrollTo(0, 500);

  await app.follow('News link');

  await expect.element(app.heading('News')).toHaveFocus();
  expect(window.scrollY).toBe(0);
});

// The page between is short, so the browser alone could not keep the place.
test('Back returns to the old place, and the focus does not move it', async () => {
  const app = await open();
  window.scrollTo(0, 500);
  await app.follow('Short link');
  await expect.element(app.heading('Short')).toHaveFocus();

  window.history.back();

  await expect.element(app.heading('Home')).toHaveFocus();
  expect(window.scrollY).toBe(500);
});

test('Back and Forward each find their own place again', async () => {
  const app = await open();
  window.scrollTo(0, 500);
  await app.follow('News link');
  await expect.element(app.heading('News')).toHaveFocus();
  window.scrollTo(0, 900);
  await app.follow('Short link');
  await expect.element(app.heading('Short')).toHaveFocus();

  window.history.back();
  await expect.element(app.heading('News')).toHaveFocus();
  expect(window.scrollY).toBe(900);

  window.history.back();
  await expect.element(app.heading('Home')).toHaveFocus();
  expect(window.scrollY).toBe(500);

  window.history.forward();
  await expect.element(app.heading('News')).toHaveFocus();
  expect(window.scrollY).toBe(900);
});

test('the link of the open page goes to its top', async () => {
  const app = await open();
  window.scrollTo(0, 500);

  await app.follow('Home link');

  await expect.element(app.heading('Home')).toHaveFocus();
  expect(window.scrollY).toBe(0);
});

test('one line reads out messages, and it stays while the pages change', async () => {
  const app = await open();
  const lines = () => document.querySelectorAll('output');
  expect(lines()).toHaveLength(1);
  const line = lines()[0];

  await app.follow('News link');
  await expect.element(app.heading('News')).toBeVisible();
  announce('A test message.');

  await expect.element(app.screen.getByRole('status')).toHaveTextContent('A test message.');
  expect(lines()).toHaveLength(1);
  expect(lines()[0]).toBe(line);
});

// The content policy blocks inline scripts.
test('the layout writes no script and no inline style of its own', async () => {
  const app = await open();
  await app.follow('News link');
  await expect.element(app.heading('News')).toBeVisible();

  expect(app.screen.container.querySelectorAll('script, style')).toHaveLength(0);
});

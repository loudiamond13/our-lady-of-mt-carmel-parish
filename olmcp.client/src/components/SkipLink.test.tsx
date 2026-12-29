import '../index.css';

import axe from 'axe-core';
import { useRef } from 'react';
import { createBrowserRouter, Link, Outlet } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { beforeEach, expect, test } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import * as c from '../../test/contract';
import { forgetVisit, useArrival } from '../hooks/useArrival';
import { PageHeading } from './PageHeading';
import { mainId, SkipLink } from './SkipLink';

beforeEach(() => {
  forgetVisit();
  window.history.replaceState(null, '', '/');
});

const name = 'Skip to main content';

function Page({ title }: { title: string }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useArrival(title, heading);
  return <PageHeading ref={heading}>{title}</PageHeading>;
}

async function open() {
  return render(
    <>
      <SkipLink className="surface-navy" />
      <header>
        <a href="/elsewhere">Header link</a>
      </header>
      <main id={mainId} tabIndex={-1}>
        <h1>The page</h1>
        <a href="/elsewhere">Page link</a>
      </main>
    </>,
  );
}

test('it is the first Tab stop, and its name says what it does', async () => {
  const screen = await open();

  await userEvent.tab();

  await expect.element(screen.getByRole('link', { name })).toHaveFocus();
});

test('it shows only with focus, at the top left', async () => {
  await page.viewport(834, 900);
  const screen = await open();
  const link = screen.getByRole('link', { name }).element();
  // Clipped to nothing, so no press or eye finds it.
  expect(getComputedStyle(link).clipPath).toBe('inset(50%)');
  // An earlier test can leave the mouse at the top left, where the link appears.
  await userEvent.unhover(link);

  await userEvent.tab();

  const box = link.getBoundingClientRect();
  expect(getComputedStyle(link).clipPath).toBe('none');
  expect({ left: box.left, top: box.top }).toEqual({ left: 8, top: 8 });
  expect(box.height).toBeGreaterThanOrEqual(44);
  expect(document.elementFromPoint(box.left + 20, box.top + 20)).toBe(link);
  expect(c.paint(link)).toEqual({ fill: c.white, text: c.ink });
  expect(getComputedStyle(link).outlineColor).toBe(c.gold);
});

test('Enter moves focus to the main area', async () => {
  const screen = await open();
  await userEvent.tab();

  await userEvent.keyboard('{Enter}');

  await expect.element(screen.getByRole('main')).toHaveFocus();
  await userEvent.tab();
  await expect.element(screen.getByRole('link', { name: 'Page link' })).toHaveFocus();
});

test('with the router it leaves the address alone, so no page arrives again', async () => {
  const router = createBrowserRouter([
    {
      element: (
        <>
          <SkipLink />
          <Link to="/news">News link</Link>
          <main id={mainId} tabIndex={-1}>
            <Outlet />
          </main>
        </>
      ),
      children: [
        { path: '/', element: <Page title="Home" /> },
        { path: '/news', element: <Page title="News" /> },
      ],
    },
  ]);
  const screen = await render(<RouterProvider router={router} />);
  await screen.getByRole('link', { name: 'News link' }).click();
  await expect.element(screen.getByRole('heading', { name: 'News' })).toHaveFocus();
  const before = window.location.href;

  screen.getByRole('link', { name }).element().focus();
  await userEvent.keyboard('{Enter}');

  await expect.element(screen.getByRole('main')).toHaveFocus();
  expect(window.location.href).toBe(before);
});

test('axe finds its target and nothing else to report', async () => {
  await open();

  const { violations } = await axe.run(document.body);

  expect(violations.map((violation) => violation.id)).toEqual([]);
});

import '../index.css';

import { StrictMode, useRef } from 'react';
import { createMemoryRouter, Link, Outlet } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { countListeners } from '../../test/listeners';
import { PageHeading } from '../components/PageHeading';
import { forgetVisit, useArrival } from './useArrival';
import { useMenu } from './useMenu';

beforeEach(async () => {
  forgetVisit();
  await page.viewport(390, 800);
});

afterEach(() => {
  vi.restoreAllMocks();
});

function Menu({ name }: { name: string }) {
  const { buttonProps, panelProps } = useMenu();
  return (
    <div>
      <button type="button" {...buttonProps}>
        {name}
      </button>
      <ul {...panelProps} className="p-6">
        <li>
          <Link to="/news">{name} news</Link>
        </li>
        <li>
          <Link to="/about">{name} about</Link>
        </li>
      </ul>
    </div>
  );
}

function Page({ name }: { name: string }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useArrival(name, heading);
  return <PageHeading ref={heading}>{name}</PageHeading>;
}

function Layout() {
  return (
    <>
      <Menu name="Menu" />
      <button type="button">Outside</button>
      <main>
        <Outlet />
        <p>Plain words</p>
      </main>
      <Menu name="More" />
    </>
  );
}

async function open(element = <Layout />) {
  const router = createMemoryRouter([
    {
      element,
      children: [
        { path: '/', element: <Page name="Home" /> },
        { path: '/news', element: <Page name="News" /> },
        { path: '/about', element: <Page name="About" /> },
      ],
    },
  ]);
  const screen = await render(
    <StrictMode>
      <RouterProvider router={router} />
    </StrictMode>,
  );
  const button = (name: string) => screen.getByRole('button', { name, exact: true });
  const link = (name: string) => screen.getByRole('link', { name, includeHidden: true });
  const isOpen = (name: string) => button(name).element().getAttribute('aria-expanded') === 'true';
  return { screen, button, link, isOpen };
}

type App = Awaited<ReturnType<typeof open>>;

async function openMenu(app: App, name = 'Menu') {
  await app.button(name).click();
  await expect.element(app.link(`${name} news`)).toBeVisible();
}

async function expectClosed(app: App, name = 'Menu') {
  await expect.poll(() => app.isOpen(name)).toBe(false);
  await expect.element(app.link(`${name} news`)).not.toBeVisible();
}

test('the button tells whether the menu is open and which part it controls, under one name', async () => {
  const app = await open();
  const button = app.button('Menu');
  const panel = app.link('Menu news').element().closest('ul');
  await expect.element(button).toHaveAttribute('aria-expanded', 'false');
  await expect.element(button).toHaveAttribute('aria-controls', panel?.id);
  await expectClosed(app);

  await openMenu(app);

  await expect.element(button).toHaveAttribute('aria-expanded', 'true');
  await expect.element(button).toHaveAccessibleName('Menu');
  expect(panel?.id).toBeTruthy();
});

test('Tab cannot reach a closed menu', async () => {
  const app = await open();
  app.button('Menu').element().focus();

  await userEvent.tab();

  await expect.element(app.button('Outside')).toHaveFocus();
});

test.for(['{Enter}', ' '])('the key "%s" opens and closes it, and focus stays on the button', async (key) => {
  const app = await open();
  app.button('Menu').element().focus();

  await userEvent.keyboard(key);
  await expect.element(app.link('Menu news')).toBeVisible();
  await expect.element(app.button('Menu')).toHaveFocus();

  await userEvent.keyboard(key);
  await expectClosed(app);
  await expect.element(app.button('Menu')).toHaveFocus();
});

test('a press on its button closes it again', async () => {
  const app = await open();
  await openMenu(app);
  app.link('Menu news').element().focus();

  await app.button('Menu').click();

  await expectClosed(app);
});

test('Tab goes from the button into the first item, and on to the next', async () => {
  const app = await open();
  await openMenu(app);

  await userEvent.tab();
  await expect.element(app.link('Menu news')).toHaveFocus();
  await userEvent.tab();
  await expect.element(app.link('Menu about')).toHaveFocus();
  expect(app.isOpen('Menu')).toBe(true);
});

test('Escape closes it and gives focus back to its button', async () => {
  const app = await open();
  await openMenu(app);
  await userEvent.tab();

  await userEvent.keyboard('{Escape}');

  await expectClosed(app);
  await expect.element(app.button('Menu')).toHaveFocus();
});

test('Escape in a closed menu does nothing', async () => {
  const app = await open();
  app.button('Outside').element().focus();

  await userEvent.keyboard('{Escape}');

  await expect.element(app.button('Outside')).toHaveFocus();
  expect(app.isOpen('Menu')).toBe(false);
  expect(app.isOpen('More')).toBe(false);
});

test.for(['press', 'Enter'])('a link chosen by %s closes it, and the new page has focus', async (way) => {
  const app = await open();
  await openMenu(app);

  if (way === 'press') {
    await app.link('Menu news').click();
  } else {
    app.link('Menu news').element().focus();
    await userEvent.keyboard('{Enter}');
  }

  await expectClosed(app);
  await expect.element(app.screen.getByRole('heading', { name: 'News' })).toHaveFocus();
});

test('a press outside closes it and does not pull focus back', async () => {
  const app = await open();
  await openMenu(app);

  await app.button('Outside').click();

  await expectClosed(app);
  await expect.element(app.button('Outside')).toHaveFocus();
});

test('a press on plain words outside closes it too', async () => {
  const app = await open();
  await openMenu(app);

  await app.screen.getByText('Plain words').click();

  await expectClosed(app);
  expect(document.activeElement).toBe(document.body);
});

test('a press on an empty part of the menu keeps it open', async () => {
  const app = await open();
  await openMenu(app);
  await userEvent.tab();
  const panel = app.link('Menu news').element().closest('ul');

  await userEvent.click(panel as HTMLElement, { position: { x: 4, y: 4 } });

  expect(app.isOpen('Menu')).toBe(true);
});

test('a window that loses the focus closes nothing', async () => {
  const app = await open();
  await openMenu(app);
  await userEvent.tab();

  // As when the visitor goes to another window: no element gets the focus, and no Tab was pressed.
  (app.link('Menu news').element() as HTMLElement).blur();

  await expect.element(app.link('Menu news')).toBeVisible();
  expect(app.isOpen('Menu')).toBe(true);
});

test('tabbing out after the last item closes it, and focus goes on', async () => {
  const app = await open();
  await openMenu(app);
  app.link('Menu about').element().focus();

  await userEvent.tab();

  await expectClosed(app);
  await expect.element(app.button('Outside')).toHaveFocus();
});

test('tabbing back past its button closes it', async () => {
  const app = await open();
  await openMenu(app, 'More');

  await userEvent.tab({ shift: true });

  await expectClosed(app, 'More');
});

test('tabbing out of a menu at the very end of the page closes it', async () => {
  const app = await open();
  await openMenu(app, 'More');
  app.link('More about').element().focus();

  await userEvent.tab();

  await expectClosed(app, 'More');
  expect(document.activeElement).not.toBe(app.button('More').element());
});

test('opening one menu closes the other', async () => {
  const app = await open();
  await openMenu(app);

  await openMenu(app, 'More');
  await expectClosed(app);

  await openMenu(app);
  await expectClosed(app, 'More');
});

test('two menus never stand open together, however the second one is opened', async () => {
  const app = await open();
  await openMenu(app);

  // A click from code: no press outside and no move of the focus.
  (app.button('More').element() as HTMLElement).click();

  await expect.element(app.link('More news')).toBeVisible();
  await expectClosed(app);
});

test('a change of the screen range closes it, and it stays closed', async () => {
  const app = await open();
  await openMenu(app);

  await page.viewport(834, 800);
  await expectClosed(app);

  await page.viewport(390, 800);
  await expectClosed(app);
});

test('a new width in the same range keeps it open', async () => {
  const app = await open();
  await openMenu(app);

  await page.viewport(600, 800);
  await new Promise(requestAnimationFrame);

  expect(app.isOpen('Menu')).toBe(true);
});

test('it listens only while open, and nothing stays when the part goes', async () => {
  const app = await open();
  const listeners = countListeners((target) => target === document);

  await openMenu(app);
  expect(listeners()).toBeGreaterThan(0);
  await userEvent.keyboard('{Escape}');
  await expectClosed(app);
  expect(listeners()).toBe(0);

  await openMenu(app);
  await app.screen.unmount();
  expect(listeners()).toBe(0);
});

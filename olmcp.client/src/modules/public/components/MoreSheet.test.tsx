import '../../../index.css';

import { createMemoryRouter, Outlet } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { afterEach, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import * as c from '../../../../test/contract';
import { highContrast, systemColor } from '../../../../test/highContrast';
import { BottomMenu } from './BottomMenu';
import { MoreSheet } from './MoreSheet';
import { phoneMenu } from './publicMenus';

const four = ['Sacraments', 'About', 'Contact', 'Give Online'];
const pressed = vi.fn<() => void>();

afterEach(async () => {
  document.documentElement.style.fontSize = '';
  pressed.mockClear();
  await highContrast(false);
});

function Layout() {
  return (
    <>
      <main>
        <button type="button" onClick={pressed}>
          Outside
        </button>
        <Outlet />
      </main>
      <BottomMenu />
    </>
  );
}

async function open(address = '/', width = 390, height = 844) {
  await page.viewport(width, height);
  const router = createMemoryRouter([{ Component: Layout, children: [{ path: '*', element: <p>The page</p> }] }], {
    initialEntries: [address],
  });
  const screen = await render(<RouterProvider router={router} />);
  await c.fontsReady();
  const more = screen.getByRole('button', { name: 'More' });
  const sheet = screen.getByRole('navigation', { name: 'More' });
  await userEvent.unhover(more.element());
  return {
    screen,
    router,
    more,
    sheet,
    outside: screen.getByRole('button', { name: 'Outside' }),
    menu: () => screen.getByRole('navigation', { name: 'Sections' }).element(),
    link: (name: string) => screen.getByRole('link', { name }),
    links: () => [...sheet.element().querySelectorAll('a')],
  };
}

const box = (element: Element) => element.getBoundingClientRect();
const style = (element: Element) => getComputedStyle(element);
const expanded = () => document.querySelector('[aria-expanded]')?.getAttribute('aria-expanded');

async function opened(...args: Parameters<typeof open>) {
  const app = await open(...args);
  await app.more.click();
  await expect.element(app.sheet).toBeVisible();
  return app;
}

test('the sheet holds the links of the header menu, from the one list', async () => {
  const router = createMemoryRouter([{ path: '*', element: <MoreSheet /> }]);
  const screen = await render(<RouterProvider router={router} />);
  const sheet = screen.getByRole('navigation', { name: 'More' }).element();
  const links = [...sheet.querySelectorAll('a')];

  expect(links.map((link) => link.textContent)).toEqual(four);
  expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual(
    phoneMenu.map((item) => [item.name, item.address]),
  );
});

test('a closed sheet shows nothing', async () => {
  const app = await open();

  await expect.element(app.more).toHaveAttribute('aria-expanded', 'false');
  expect(app.screen.getByRole('navigation').elements()).toHaveLength(1);
  expect(app.screen.getByRole('link', { name: 'Sacraments' }).elements()).toHaveLength(0);
});

test('the open sheet sits right above the menu, after "More" in reading order, and is not a dialog', async () => {
  const app = await opened();
  const sheet = app.sheet.element();

  expect(box(sheet).bottom).toBe(box(app.menu()).top);
  expect([box(sheet).left, box(sheet).right]).toEqual([0, 390]);
  expect(app.more.element().compareDocumentPosition(sheet)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  expect(app.more.element().getAttribute('aria-controls')).toBe(sheet.id);
  expect(document.querySelector('[role="dialog"], dialog, [aria-modal], [inert]')).toBeNull();
  // Focus stays on the button.
  await expect.element(app.more).toHaveFocus();
});

test('the page behind stays usable', async () => {
  const app = await opened();
  expect(style(document.body).overflow).toBe('visible');
  expect(style(document.documentElement).overflow).toBe('visible');

  await app.outside.click();

  expect(pressed).toHaveBeenCalledOnce();
  await expect.poll(expanded).toBe('false');
});

test('the sheet has the look of the contract', async () => {
  const app = await opened();
  const sheet = app.sheet.element();

  expect(style(sheet).backgroundColor).toBe(c.white);
  expect(style(sheet).borderRadius).toBe('20px 20px 0px 0px');
  expect(style(sheet).padding).toBe('14px 20px 8px');
  expect(style(sheet).boxShadow).toContain('rgba(11, 27, 69, 0.35) 0px -16px 40px -16px');
  // Four rows of 48 px with their line, and the padding.
  expect(box(sheet).height).toBe(14 + 4 * 49 + 8);
  for (const link of app.links()) {
    expect(box(link).width).toBe(350);
    expect(box(link).height).toBeGreaterThanOrEqual(48);
    expect([style(link).fontSize, style(link).fontWeight]).toEqual(['16px', '600']);
    expect(style(link).color).toBe(c.ink);
    const row = link.parentElement!;
    expect([style(row).borderBottomWidth, style(row).borderBottomColor]).toEqual(['1px', c.divider]);
  }
});

test('a link of the sheet turns navy under the pointer, as links on light do', async () => {
  const app = await opened();
  const link = app.link('About');

  await userEvent.hover(link);

  await expect.poll(() => style(link.element()).color).toBe(c.navy);
  await userEvent.unhover(app.more.element());
});

test('the current page is marked in the sheet, with no other look', async () => {
  const app = await opened('/about');

  await expect.element(app.link('About')).toHaveAttribute('aria-current', 'page');
  expect(app.sheet.element().querySelectorAll('[aria-current]')).toHaveLength(1);
  expect(style(app.link('About').element()).color).toBe(c.ink);
});

test('the button closes the sheet again, and focus stays on it', async () => {
  const app = await opened();

  await app.more.click();

  await expect.element(app.more).toHaveAttribute('aria-expanded', 'false');
  await expect.element(app.sheet).not.toBeInTheDocument();
  await expect.element(app.more).toHaveFocus();
});

test('Escape closes the sheet and focus returns to "More"', async () => {
  const app = await opened();
  await userEvent.tab();
  await userEvent.tab();
  await expect.element(app.link('About')).toHaveFocus();

  await userEvent.keyboard('{Escape}');

  await expect.poll(expanded).toBe('false');
  await expect.element(app.more).toHaveFocus();
});

test('choosing a link closes the sheet and opens the page', async () => {
  const app = await opened();

  await app.link('Contact').click();

  await expect.poll(() => app.router.state.location.pathname).toBe('/contact');
  await expect.poll(expanded).toBe('false');
});

test('a link to the page already shown closes the sheet too', async () => {
  const app = await opened('/about');

  await app.link('About').click();

  await expect.poll(expanded).toBe('false');
});

test('Tab out of the last link closes the sheet', async () => {
  const app = await opened();
  for (let i = 0; i < four.length; i++) await userEvent.tab();
  await expect.element(app.link('Give Online')).toHaveFocus();
  await expect.element(app.more).toHaveAttribute('aria-expanded', 'true');

  await userEvent.tab();

  await expect.poll(expanded).toBe('false');
});

test('a change of page closes the sheet, also without a link', async () => {
  const app = await opened();

  await app.router.navigate('/news');

  await expect.poll(expanded).toBe('false');
});

test('at 640 by 320 px the open sheet stays on the screen, above the menu', async () => {
  const app = await opened('/', 640, 320);
  const sheet = app.sheet.element();

  expect(box(sheet).top).toBeGreaterThanOrEqual(0);
  expect(box(sheet).bottom).toBe(box(app.menu()).top);
  expect(box(app.menu()).bottom).toBe(320);
});

test('on a lower screen the sheet scrolls inside itself, and each link can be reached', async () => {
  const app = await opened('/', 640, 240);
  const sheet = app.sheet.element();

  expect(box(sheet).top).toBeGreaterThanOrEqual(0);
  expect(box(sheet).bottom).toBe(box(app.menu()).top);
  expect(sheet.scrollHeight).toBeGreaterThan(sheet.clientHeight);
  expect(style(sheet).overflowY).toBe('auto');

  for (const name of four) {
    await userEvent.tab();
    await expect.element(app.link(name)).toHaveFocus();
    const link = box(app.link(name).element());
    expect(link.top).toBeGreaterThanOrEqual(box(sheet).top);
    expect(link.bottom).toBeLessThanOrEqual(box(sheet).bottom);
  }
});

test('in high contrast the sheet has a line at its top (D-398)', async () => {
  const app = await open();
  await userEvent.click(app.more);
  const sheet = app.sheet.element();
  expect(style(sheet).borderTopWidth).toBe('0px');

  await highContrast(true);

  expect(style(sheet).borderTopWidth).toBe('1px');
  expect(style(sheet).borderTopColor).not.toBe(systemColor('Canvas'));
});

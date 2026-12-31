import '../index.css';

import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import html from '../../index.html?raw';
import PublicLayout from './PublicLayout';

beforeEach(async () => {
  await page.viewport(1440, 900);
});

afterEach(() => {
  document.documentElement.style.fontSize = '';
  window.scrollTo(0, 0);
});

async function open() {
  const router = createMemoryRouter([
    {
      Component: PublicLayout,
      children: [
        { path: '/', element: <p>The page itself</p> },
        { path: '*', element: <p>Another page</p> },
      ],
    },
  ]);
  const screen = await render(<RouterProvider router={router} />);
  return { screen, router };
}

test('the header holds the parish name as a link to the home page', async () => {
  const { screen } = await open();

  const link = screen.getByRole('banner').getByRole('link', { name: 'Our Lady of Mt. Carmel Parish' });

  await expect.element(link).toHaveAttribute('href', '/');
});

test('the page shows inside the one main landmark', async () => {
  const { screen } = await open();

  await expect.element(screen.getByRole('main').getByText('The page itself')).toBeVisible();
  expect(screen.getByRole('main').elements()).toHaveLength(1);
});

test('the skip link is the first Tab stop, and it moves focus to the main area', async () => {
  const { screen } = await open();
  const skip = screen.getByRole('link', { name: 'Skip to main content' });

  await userEvent.tab();
  await expect.element(skip).toHaveFocus();
  // It lies on the navy header, so its ring is gold.
  expect(getComputedStyle(skip.element()).outlineColor).toBe('rgb(255, 200, 87)');

  await userEvent.keyboard('{Enter}');

  await expect.element(screen.getByRole('main')).toHaveFocus();
  await expect.element(screen.getByRole('main')).toHaveAttribute('tabindex', '-1');
});

test('a page change keeps the same header and footer', async () => {
  const { screen, router } = await open();
  const header = screen.getByRole('banner').element();
  const footer = screen.getByRole('contentinfo').element();

  await router.navigate('/news');

  await expect.element(screen.getByText('Another page')).toBeVisible();
  expect(screen.getByRole('banner').element()).toBe(header);
  expect(screen.getByRole('contentinfo').element()).toBe(footer);
});

const box = (element: Element) => element.getBoundingClientRect();

test.for([
  [390, 844],
  [834, 1000],
  [1440, 900],
] as const)('at %i by %i the footer of a short page sits at the bottom of the screen', async ([width, height]) => {
  await page.viewport(width, height);
  const { screen } = await open();
  const header = screen.getByRole('banner').element();
  const main = screen.getByRole('main').element();
  const footer = screen.getByRole('contentinfo').element();

  expect(box(main).top).toBe(box(header).bottom);
  expect(box(footer).top).toBe(box(main).bottom);
  expect(box(footer).bottom).toBe(height);
});

test('the footer of a long page follows its content', async () => {
  const { screen } = await open();
  const main = screen.getByRole('main').element();
  const tall = document.createElement('div');
  tall.className = 'h-500';
  main.append(tall);

  const footer = screen.getByRole('contentinfo').element();

  expect(box(footer).top).toBe(box(main).bottom);
  expect(box(footer).bottom).toBeGreaterThan(900);
  tall.remove();
});

const sections = () => document.querySelector('nav[aria-label="Sections"]');

test.for([
  [767, 320],
  [767, 1200],
  [320, 640],
] as const)('at %i by %i the bottom menu is there, after the footer in reading order', async ([width, height]) => {
  await page.viewport(width, height);
  const { screen } = await open();
  const menu = screen.getByRole('navigation', { name: 'Sections' }).element();
  const footer = screen.getByRole('contentinfo').element();

  expect(footer.compareDocumentPosition(menu)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  expect(box(menu).bottom).toBe(height);
});

test.for([
  [768, 320],
  [768, 1200],
  [1440, 900],
] as const)('at %i by %i there is no bottom menu and no room for one', async ([width, height]) => {
  await page.viewport(width, height);
  const { screen } = await open();

  expect(sections()).toBeNull();
  expect(getComputedStyle(screen.getByRole('contentinfo').element()).paddingBottom).toBe('0px');
});

test('the bottom menu comes and goes with the window, and its sheet comes back closed', async () => {
  await page.viewport(767, 800);
  const { screen } = await open();
  await screen.getByRole('button', { name: 'More' }).click();

  await page.viewport(768, 800);
  await expect.poll(sections).toBeNull();
  await page.viewport(767, 800);

  await expect.element(screen.getByRole('button', { name: 'More' })).toHaveAttribute('aria-expanded', 'false');
});

// D-273.
test.for(['100%', '200%'])(
  'at the end of a long page the footer links stand above the menu, with text at %s',
  async (text) => {
    await page.viewport(320, 640);
    document.documentElement.style.fontSize = text;
    const { screen } = await open();
    const tall = document.createElement('div');
    tall.className = 'h-500';
    screen.getByRole('main').element().append(tall);

    window.scrollTo(0, document.documentElement.scrollHeight);

    const menu = box(screen.getByRole('navigation', { name: 'Sections' }).element());
    const last = screen.getByRole('link', { name: 'Staff sign in' }).element();
    expect(box(last).bottom).toBeLessThanOrEqual(menu.top);
    // The room is the navy of the footer, so no other color shows between it and the menu.
    const footer = screen.getByRole('contentinfo').element();
    // A scroll to the end can stop a part of a pixel short.
    expect(Math.abs(box(footer).bottom - 640)).toBeLessThan(1);
    expect(getComputedStyle(footer).paddingBottom).toBe(text === '100%' ? '88px' : '176px');
    tall.remove();
  },
);

test('opening the sheet closes the header menu, and the other way round', async () => {
  await page.viewport(390, 844);
  const { screen } = await open();
  const menu = screen.getByRole('button', { name: 'Menu' });
  const more = screen.getByRole('button', { name: 'More' });

  await menu.click();
  await expect.element(menu).toHaveAttribute('aria-expanded', 'true');

  await more.click();
  await expect.element(more).toHaveAttribute('aria-expanded', 'true');
  await expect.element(menu).toHaveAttribute('aria-expanded', 'false');

  await menu.click();
  await expect.element(menu).toHaveAttribute('aria-expanded', 'true');
  await expect.element(more).toHaveAttribute('aria-expanded', 'false');
});

// D-271: an open menu never runs off the screen, and behind the fixed menu counts as off.
test('on a very low screen the open header menu ends above the bottom menu', async () => {
  await page.viewport(640, 320);
  const { screen } = await open();

  await screen.getByRole('button', { name: 'Menu' }).click();

  const header = screen.getByRole('navigation', { name: 'Menu' }).element();
  const bottom = screen.getByRole('navigation', { name: 'Sections' }).element();
  expect(box(header).bottom).toBeLessThanOrEqual(box(bottom).top);
  expect(header.scrollHeight).toBeGreaterThan(header.clientHeight);
});

test('the page may draw into the safe areas, so the menu can stand clear of the home bar', () => {
  const tag = /<meta name="viewport" content="([^"]*)"/.exec(html)?.[1];

  expect(tag?.split(', ')).toEqual(['width=device-width', 'initial-scale=1.0', 'viewport-fit=cover']);
});

// Every value that a style rule gives to one property, also inside media and layer blocks.
function declared(selector: string, property: string) {
  const rules = (list: CSSRuleList): CSSRule[] =>
    [...list].flatMap((rule) => [rule, ...(rule instanceof CSSGroupingRule ? rules(rule.cssRules) : [])]);
  return [...document.styleSheets]
    .flatMap((sheet) => rules(sheet.cssRules))
    .filter((rule): rule is CSSStyleRule => rule instanceof CSSStyleRule && rule.selectorText === selector)
    .map((rule) => rule.style.getPropertyValue(property))
    .filter(Boolean);
}

// A test cannot give the browser a notch here. The browser test on the published app does.
test.for(['left', 'right'])('the page keeps its %s side clear of a notch', (side) => {
  expect(declared('body', `padding-${side}`)).toContain(`env(safe-area-inset-${side})`);
});

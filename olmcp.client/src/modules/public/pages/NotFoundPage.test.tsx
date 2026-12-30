import '../../../index.css';

import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { expect, test } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { fontsReady, navy, primary, white } from '../../../../test/contract';
import NotFoundPage from './NotFoundPage';

// The page holds links, so it needs a router around it.
const shown = () => render(<RouterProvider router={createMemoryRouter([{ path: '/', Component: NotFoundPage }])} />);

async function shownAt(width: number) {
  await page.viewport(width, 900);
  const screen = await shown();
  await fontsReady();
  return {
    heading: screen.getByRole('heading', { level: 1 }).element(),
    button: screen.getByRole('link', { name: 'Go to the home page' }).element(),
    massTimes: screen.getByRole('link', { name: 'Mass Times' }).element(),
    news: screen.getByRole('link', { name: 'News' }).element(),
  };
}

const box = (element: Element) => element.getBoundingClientRect();
const style = (element: Element) => getComputedStyle(element);

test('the page says in plain words that nothing was found', async () => {
  const screen = await shown();

  await expect.element(screen.getByRole('heading', { level: 1 })).toHaveTextContent('We could not find that page.');
  await expect.element(screen.getByText('It may have moved, or the address may be mistyped.')).toBeVisible();
});

test('the page offers the home page, Mass Times and News', async () => {
  const screen = await shown();

  await expect.element(screen.getByRole('link', { name: 'Go to the home page' })).toHaveAttribute('href', '/');
  await expect.element(screen.getByRole('link', { name: 'Mass Times' })).toHaveAttribute('href', '/mass-times');
  await expect.element(screen.getByRole('link', { name: 'News' })).toHaveAttribute('href', '/news');
});

test('the tab title says that the page was not found', async () => {
  await shown();

  await expect.poll(() => document.title).toBe('Page not found | Our Lady of Mt. Carmel Parish');
});

// "Page not found" of the UI contract.
test('the button is the main button of the contract', async () => {
  const { heading, button } = await shownAt(834);
  // An earlier test can leave the pointer where the button is.
  await userEvent.hover(heading);

  expect(style(button).backgroundColor).toBe(primary);
  expect(style(button).color).toBe(white);
  expect(style(button).fontSize).toBe('15px');
  expect(style(button).fontWeight).toBe('600');
  expect(style(button).paddingLeft).toBe('20px');
  expect(style(button).paddingRight).toBe('20px');
  expect(style(button).borderTopLeftRadius).toBe('10px');
  expect(box(button).height).toBeGreaterThanOrEqual(44);
});

test('the button fills the width on a phone, and only there', async () => {
  const phone = await shownAt(390);
  expect(box(phone.button).width).toBeCloseTo(box(phone.heading).width, 0);

  for (const width of [834, 1440]) {
    await page.viewport(width, 900);
    expect(box(phone.button).width).toBeLessThan(240);
  }
});

test('the two links are blue, underlined, bold, 24 px apart and large enough to press', async () => {
  const { massTimes, news } = await shownAt(390);

  for (const link of [massTimes, news]) {
    expect(style(link).color).toBe(primary);
    expect(style(link).textDecorationLine).toBe('underline');
    expect(style(link).fontWeight).toBe('600');
    expect(box(link).height).toBeGreaterThanOrEqual(44);
    expect(box(link).width).toBeGreaterThanOrEqual(44);
  }
  expect(box(news).left - box(massTimes).right).toBeCloseTo(24, 0);
});

test('a link turns navy under the pointer', async () => {
  await shownAt(834);
  const link = page.getByRole('link', { name: 'Mass Times' });

  await link.hover();

  await expect.poll(() => style(link.element()).color).toBe(navy);
  await page.getByRole('heading').hover();
});

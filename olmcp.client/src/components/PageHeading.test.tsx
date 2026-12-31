import '../index.css';

import { expect, test } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import * as c from '../../test/contract';
import { PageHeading } from './PageHeading';

test('it is the one top heading of the page', async () => {
  const screen = await render(<PageHeading>News</PageHeading>);

  await expect.element(screen.getByRole('heading', { level: 1, name: 'News' })).toBeVisible();
  expect(screen.getByRole('heading').elements()).toHaveLength(1);
});

test('code can focus it, and Tab passes it by', async () => {
  const screen = await render(
    <>
      <button type="button">Before</button>
      <PageHeading>News</PageHeading>
      <button type="button">After</button>
    </>,
  );
  const heading = screen.getByRole('heading');

  screen.getByRole('button', { name: 'Before' }).element().focus();
  await userEvent.tab();
  await expect.element(screen.getByRole('button', { name: 'After' })).toHaveFocus();

  heading.element().focus();
  await expect.element(heading).toHaveFocus();
});

// A key press first: the ring shows for people who use the keyboard.
async function ringOf(element: HTMLElement | SVGElement) {
  await userEvent.keyboard('{Shift}');
  element.focus();
  const style = getComputedStyle(element);
  return { line: style.outlineStyle, color: style.outlineColor };
}

test.for([
  ['surface-light', c.primary],
  ['surface-navy', c.gold],
] as const)('inside %s the focus ring has the color of that surface', async ([surface, color]) => {
  const screen = await render(
    <div className={surface}>
      <PageHeading>News</PageHeading>
    </div>,
  );

  expect(await ringOf(screen.getByRole('heading').element())).toEqual({ line: 'solid', color });
});

test('the surface can be named on the heading itself, and its looks can be set', async () => {
  const screen = await render(<PageHeading className="surface-navy text-surface">Dashboard</PageHeading>);
  const heading = screen.getByRole('heading').element();

  expect((await ringOf(heading)).color).toBe(c.gold);
  expect(getComputedStyle(heading).color).toBe(c.white);
});

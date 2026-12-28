import '../index.css';

import { expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import * as c from '../../test/contract';
import { IconButton } from './IconButton';

// A drawing of the test's own, with a name that must not be heard.
const icon = (
  <svg width="22" height="22" viewBox="0 0 22 22">
    <title>Three lines</title>
    <path d="M3 6h16M3 11h16M3 16h16" stroke="currentColor" />
  </svg>
);

test('its name is the words it is given, and the icon is hidden from screen readers', async () => {
  const screen = await render(<IconButton label="Menu" icon={icon} />);

  const button = screen.getByRole('button', { name: 'Menu', exact: true });

  await expect.element(button).toBeVisible();
  await expect.element(button).toHaveAttribute('type', 'button');
  expect(button.element().querySelector('svg')?.closest('[aria-hidden="true"]')).not.toBeNull();
});

test('a use without a name does not pass the type check', () => {
  // The type check runs over this file, and fails if the next line is ever allowed.
  // @ts-expect-error a name in words is required
  const unnamed = () => <IconButton icon={icon} />;

  expect(unnamed).toBeTypeOf('function');
});

test('it passes the state and the press on', async () => {
  const onClick = vi.fn();
  const screen = await render(<IconButton label="Menu" icon={icon} aria-expanded={false} onClick={onClick} />);
  const button = screen.getByRole('button');

  await userEvent.click(button);

  expect(onClick).toHaveBeenCalledOnce();
  await expect.element(button).toHaveAttribute('aria-expanded', 'false');
});

test('it has the colors of the menu button', async () => {
  const screen = await render(
    <div className="surface-navy bg-navy">
      <IconButton label="Menu" icon={icon} />
    </div>,
  );
  const button = screen.getByRole('button').element() as HTMLButtonElement;

  await userEvent.unhover(button);
  expect(c.paint(button)).toEqual({ fill: c.ridgeBack, text: c.white });
  await userEvent.hover(button);
  expect(c.paint(button)).toEqual({ fill: c.placeholderNavy, text: c.white });
  await c.press(button);
  expect(c.paint(button)).toEqual({ fill: c.ridgeBackFacet, text: c.white });
  await c.release();
  expect(getComputedStyle(button).transitionDuration).toBe('0s');
});

test.for([
  { width: 390, side: 44 },
  { width: 834, side: 46 },
])('at $width px wide it is $side by $side, and never under 44', async ({ width, side }, { onTestFinished }) => {
  onTestFinished(() => {
    document.documentElement.style.fontSize = '';
  });
  await page.viewport(width, 800);
  const screen = await render(<IconButton label="Menu" icon={icon} />);
  const button = screen.getByRole('button').element();

  const box = button.getBoundingClientRect();
  expect([box.width, box.height]).toEqual([side, side]);
  expect(getComputedStyle(button).borderRadius).toBe('12px');

  document.documentElement.style.fontSize = '200%';
  expect(button.getBoundingClientRect().width).toBeGreaterThanOrEqual(44);
  expect(button.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
});

test('keyboard focus shows a gold ring on navy', async () => {
  const screen = await render(
    <div className="surface-navy bg-navy">
      <IconButton label="Menu" icon={icon} />
    </div>,
  );
  const button = screen.getByRole('button').element();

  await userEvent.tab();

  expect(document.activeElement).toBe(button);
  const style = getComputedStyle(button);
  expect([style.outlineStyle, style.outlineWidth, style.outlineColor]).toEqual(['solid', '3px', c.gold]);
});

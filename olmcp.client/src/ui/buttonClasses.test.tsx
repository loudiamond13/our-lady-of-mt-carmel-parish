import '../index.css';

import { afterEach, expect, test } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import * as c from '../../test/contract';
import { highContrast, systemColor } from '../../test/highContrast';
import { buttonClasses } from './buttonClasses';

// The "Control states" table of the UI contract.
const looks = [
  {
    look: 'main',
    surface: 'surface-light',
    normal: { fill: c.primary, text: c.white },
    hover: { fill: c.primarySmall, text: c.white },
    pressed: { fill: c.navy, text: c.white },
  },
  {
    look: 'gold',
    surface: 'surface-navy bg-navy',
    normal: { fill: c.gold, text: c.ink },
    hover: { fill: c.white, text: c.ink },
    pressed: { fill: c.onNavy, text: c.ink },
  },
  {
    look: 'white',
    surface: 'surface-navy bg-navy',
    normal: { fill: c.white, text: c.navy },
    hover: { fill: c.paleBlue, text: c.navy },
    pressed: { fill: c.onNavy, text: c.navy },
  },
  {
    look: 'outlined',
    surface: 'surface-navy bg-navy',
    normal: { fill: c.clear, text: c.white },
    hover: { fill: c.ridgeBack, text: c.white },
    pressed: { fill: c.placeholderNavy, text: c.white },
  },
  {
    look: 'secondary',
    surface: 'surface-light',
    normal: { fill: c.white, text: c.ink },
    hover: { fill: c.paleBlue, text: c.ink },
    pressed: { fill: c.placeholderLight, text: c.ink },
  },
] as const;

test.for(looks)('$look: normal, hover and pressed colors', async ({ look, surface, normal, hover, pressed }) => {
  const screen = await render(
    <div className={surface}>
      <button type="button" className={buttonClasses(look)}>
        Press
      </button>
    </div>,
  );
  const button = screen.getByRole('button').element();

  await userEvent.unhover(button);
  expect(c.paint(button)).toEqual(normal);
  await userEvent.hover(button);
  expect(c.paint(button)).toEqual(hover);
  await c.press(button);
  expect(c.paint(button)).toEqual(pressed);
  await c.release();
});

test.for(looks)('$look: a link with the same look changes on hover too', async ({ look, surface, normal, hover }) => {
  const screen = await render(
    <div className={surface}>
      <a href="/somewhere" className={buttonClasses(look)}>
        Open
      </a>
    </div>,
  );
  const link = screen.getByRole('link').element();

  await userEvent.unhover(link);
  expect(c.paint(link)).toEqual(normal);
  expect(getComputedStyle(link).textDecorationLine).toBe('none');
  expect(link.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
  await userEvent.hover(link);
  expect(c.paint(link)).toEqual(hover);
});

// The navy looks have no disabled state in the contract.
test.for(['main', 'secondary'] as const)('%s: a disabled button stays the same under the pointer', async (look) => {
  const screen = await render(
    <button type="button" disabled className={buttonClasses(look)}>
      Press
    </button>,
  );
  const button = screen.getByRole('button').element();
  const disabled = { fill: c.divider, text: c.textSecondary };

  await userEvent.unhover(button);
  expect(c.paint(button)).toEqual(disabled);
  await userEvent.hover(button, { force: true });
  expect(c.paint(button)).toEqual(disabled);
});

test.for([
  { look: 'main', border: '0px', color: null },
  { look: 'gold', border: '0px', color: null },
  { look: 'white', border: '0px', color: null },
  { look: 'outlined', border: '1px', color: c.borderOnNavy },
  { look: 'secondary', border: '1px', color: c.borderSecondary },
] as const)('$look: a border of $border', async ({ look, border, color }) => {
  const screen = await render(
    <button type="button" className={buttonClasses(look)}>
      Press
    </button>,
  );
  const style = getComputedStyle(screen.getByRole('button').element());

  // A look without a border has no border color to check.
  const found = { width: style.borderTopWidth, color: color && style.borderTopColor };
  expect(found).toEqual({ width: border, color });
});

test.for([
  { look: 'main', radius: '10px', padding: '0px 20px', size: '15px', weight: '600' },
  { look: 'gold', radius: '12px', padding: '15px 26px', size: '16px', weight: '700' },
  { look: 'white', radius: '10px', padding: '11px 20px', size: '16px', weight: '600' },
  { look: 'outlined', radius: '12px', padding: '14px 24px', size: '16px', weight: '600' },
  { look: 'secondary', radius: '10px', padding: '0px 20px', size: '15px', weight: '600' },
] as const)('$look: its shape and type on a tablet', async ({ look, radius, padding, size, weight }) => {
  await page.viewport(834, 900);
  const screen = await render(
    <button type="button" className={buttonClasses(look)}>
      Press
    </button>,
  );
  const style = getComputedStyle(screen.getByRole('button').element());

  expect([style.borderRadius, style.padding, style.fontSize, style.fontWeight]).toEqual([
    radius,
    padding,
    size,
    weight,
  ]);
  // States change at once.
  expect(style.transitionDuration).toBe('0s');
});

test('the white button has the size of the desktop menu from 1280 px', async () => {
  await page.viewport(1280, 900);
  const screen = await render(
    <button type="button" className={buttonClasses('white')}>
      Give Online
    </button>,
  );

  expect(getComputedStyle(screen.getByRole('button').element()).fontSize).toBe('15px');
});

afterEach(() => highContrast(false));

test.for(looks)('$look: in high contrast it keeps the shape of a button (D-359)', async ({ look, surface }) => {
  await highContrast(true);
  const screen = await render(
    <div className={surface}>
      <a href="/news" className={buttonClasses(look)}>
        Press
      </a>
    </div>,
  );
  const button = screen.getByRole('link').element();

  expect(getComputedStyle(button).borderTopWidth).toBe('1px');
  expect(getComputedStyle(button).borderTopStyle).toBe('solid');
  expect(getComputedStyle(button).borderTopColor).not.toBe(systemColor('Canvas'));
});

// D-365: a busy button has the look of a disabled one, also in high contrast.
test.for(['main', 'secondary'] as const)('%s: in high contrast a busy button is grey', async (look) => {
  await highContrast(true);
  const screen = await render(
    <button type="button" aria-disabled="true" className={buttonClasses(look)}>
      Press
    </button>,
  );
  const { color, borderTopColor } = getComputedStyle(screen.getByRole('button').element());

  expect(systemColor('GrayText')).not.toBe(systemColor('ButtonText'));
  expect([color, borderTopColor]).toEqual([systemColor('GrayText'), systemColor('GrayText')]);
});

test.for(['main', 'gold', 'white'] as const)('%s: the normal look has no line around it', async (look) => {
  const screen = await render(
    <button type="button" className={buttonClasses(look)}>
      Press
    </button>,
  );

  expect(getComputedStyle(screen.getByRole('button').element()).borderTopWidth).toBe('0px');
});

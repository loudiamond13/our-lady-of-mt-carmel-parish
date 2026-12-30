import { expect } from 'vitest';
import { cdp } from 'vitest/browser';

export const motion = (value: 'reduce' | 'no-preference' | '') =>
  cdp().send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value }] });

/** The three lines of the menu icon: how far each one is turned, and how much of it shows. */
export const lines = (button: Element) =>
  [...button.querySelectorAll('path')].map((line) => {
    const { transform, opacity } = getComputedStyle(line);
    const { a, b } = new DOMMatrix(transform);
    return [Math.round((Math.atan2(b, a) * 180) / Math.PI), Number(opacity)];
  });

export const threeLines = [
  [0, 1],
  [0, 1],
  [0, 1],
];
export const aCross = [
  [45, 1],
  [0, 0],
  [-45, 1],
];

/** D-352: opens and shuts the menu, and looks at it on the way. */
export async function slidesOpenAndShut(header: Element, button: Element, menu: Element) {
  const height = () => menu.getBoundingClientRect().height;
  // Each step of the movement is set by hand, so the speed of the computer plays no part.
  const moving = () => header.getAnimations({ subtree: true });
  const goTo = (time: number) =>
    moving().forEach((animation) => {
      animation.pause();
      animation.currentTime = time;
    });
  const finish = () => moving().forEach((animation) => animation.finish());
  const press = async () => {
    button.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await expect.poll(() => moving().length).toBeGreaterThan(0);
  };
  expect(lines(button)).toEqual(threeLines);

  await press();
  goTo(0);
  // From nothing, so the page below does not jump.
  expect(height()).toBeLessThan(1);
  goTo(80);
  const half = height();
  finish();
  await expect.poll(() => moving().length).toBe(0);
  const full = height();
  expect(half).toBeGreaterThan(10);
  expect(half).toBeLessThan(full - 1);
  expect(lines(button)).toEqual(aCross);

  await press();
  goTo(80);
  expect(height()).toBeGreaterThan(1);
  expect(height()).toBeLessThan(full - 1);
  // A closing menu can no longer be used, though a part of it still shows.
  expect(menu.matches('[inert]')).toBe(true);
  goTo(199.9);
  expect(height()).toBeLessThan(1);
  finish();
  await expect.poll(() => menu.checkVisibility()).toBe(false);
  expect(lines(button)).toEqual(threeLines);
}

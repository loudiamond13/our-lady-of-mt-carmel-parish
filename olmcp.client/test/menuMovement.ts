import { flushSync } from 'react-dom';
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

/** Only a closing menu may keep its display for a while. With an opening one, a Tab could pass by its links. */
export const keepsDisplay = (menu: Element) => getComputedStyle(menu).transitionProperty.includes('display');

/** Each step of the movement is set by hand, so the speed of the computer plays no part. */
export function byHand(header: Element, button: Element) {
  const moving = () => header.getAnimations({ subtree: true });
  const goTo = (time: number) =>
    moving().forEach((animation) => {
      animation.pause();
      animation.currentTime = time;
    });
  return {
    goTo,
    /** Stops the movement at its start, before any time can pass. */
    press: () => {
      flushSync(() => button.dispatchEvent(new MouseEvent('click', { bubbles: true })));
      expect(moving().length).toBeGreaterThan(0);
      goTo(0);
    },
    finish: async () => {
      moving().forEach((animation) => animation.finish());
      await expect.poll(() => moving().length).toBe(0);
    },
  };
}

/** D-352: opens and shuts the menu, and looks at it on the way. */
export async function slidesOpenAndShut(header: Element, button: Element, menu: Element) {
  const height = () => menu.getBoundingClientRect().height;
  const { press, goTo, finish } = byHand(header, button);
  expect(lines(button)).toEqual(threeLines);

  press();
  expect(keepsDisplay(menu)).toBe(false);
  // From nothing, so the page below does not jump.
  expect(height()).toBeLessThan(1);
  goTo(80);
  const half = height();
  await finish();
  const full = height();
  expect(half).toBeGreaterThan(10);
  expect(half).toBeLessThan(full - 1);
  expect(lines(button)).toEqual(aCross);

  press();
  expect(keepsDisplay(menu)).toBe(true);
  goTo(80);
  expect(height()).toBeGreaterThan(1);
  expect(height()).toBeLessThan(full - 1);
  // A closing menu can no longer be used, though a part of it still shows.
  expect(menu.matches('[inert]')).toBe(true);
  goTo(199.9);
  expect(height()).toBeLessThan(1);
  await finish();
  await expect.poll(() => menu.checkVisibility()).toBe(false);
  expect(lines(button)).toEqual(threeLines);
}

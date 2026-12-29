import '../../../index.css';

import axe from 'axe-core';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { afterEach, expect, test } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import * as c from '../../../../test/contract';
import { WelcomeArea } from './WelcomeArea';

const parish = 'Our Lady of Mt. Carmel Parish';
const short = 'A Catholic community gathered in faith, prayer and service.';
const long = `${short} Join us for Mass, the sacraments and parish life.`;

// One row for each size of the contract. "below" is the room under the text, down to the block's edge.
const sizes = [
  { width: 390, heading: 44, arch: [280, 350], ridge: 170, strip: 10, below: null },
  { width: 834, heading: 58, arch: [300, 470], ridge: 200, strip: 12, below: 196 },
  { width: 1280, heading: 69.12, arch: [460, 600], ridge: 250, strip: 12, below: 236 },
  { width: 1440, heading: 76, arch: [460, 600], ridge: 250, strip: 12, below: 236 },
  { width: 1920, heading: 76, arch: [460, 600], ridge: 250, strip: 12, below: 236 },
];

afterEach(() => {
  document.documentElement.style.fontSize = '';
});

const style = (element: Element) => getComputedStyle(element);
const box = (element: Element) => element.getBoundingClientRect();
const textStyle = (element: Element) => {
  const s = style(element);
  return [s.fontSize, s.fontWeight, s.lineHeight, s.letterSpacing, s.color];
};

async function open(width: number) {
  await page.viewport(width, 1000);
  const router = createMemoryRouter([
    { path: '/', element: <WelcomeArea /> },
    { path: '*', element: <p>Another page</p> },
  ]);
  const screen = await render(<RouterProvider router={router} />);
  await c.fontsReady();
  const block = screen.container.firstElementChild;
  if (!(block instanceof HTMLElement)) throw new Error('there is no welcome area');
  await userEvent.unhover(block);
  const find = (selector: string) => {
    const found = block.querySelector<HTMLElement>(selector);
    if (!found) throw new Error(`nothing matches ${selector}`);
    return found;
  };
  const picture = find('img');
  const arch = picture.parentElement!;
  const ridge = find('svg').parentElement!;
  return { screen, router, block, find, arch, ridge, links: () => [...block.querySelectorAll('a')] };
}

// The words as they stand on the page, one entry for each part, from the top.
const shown = (block: Element) =>
  [...block.querySelectorAll('h1, p, a')].map((element) => `${element.tagName} ${element.textContent}`);

test('a phone shows the heading and the short paragraph, with no eyebrow and no button', async () => {
  const app = await open(390);

  expect(shown(app.block)).toEqual([`H1 ${parish}`, `P ${short}`]);
});

for (const width of [834, 1440]) {
  test(`at ${width} px the eyebrow, heading, paragraph and two buttons stand in this order`, async () => {
    const app = await open(width);

    expect(shown(app.block)).toEqual([
      'P Welcome home',
      `H1 ${parish}`,
      `P ${long}`,
      'A See Mass Times',
      'A Plan a Visit',
    ]);
    expect(app.links().map((link) => link.getAttribute('href'))).toEqual(['/mass-times', '/plan-a-visit']);
  });
}

test('the two buttons open their pages', async () => {
  for (const [name, address] of [
    ['See Mass Times', '/mass-times'],
    ['Plan a Visit', '/plan-a-visit'],
  ] as const) {
    const app = await open(1440);

    await app.screen.getByRole('link', { name }).click();

    await expect.poll(() => app.router.state.location.pathname).toBe(address);
    await app.screen.unmount();
  }
});

for (const { width, heading, arch, ridge, strip, below } of sizes) {
  test(`at ${width} px the heading, the arch and the ridgeline have their sizes`, async () => {
    const app = await open(width);
    const h1 = app.find('h1');
    const block = box(app.block);

    expect(parseFloat(style(h1).fontSize)).toBeCloseTo(heading, 1);
    expect([box(app.arch).width, box(app.arch).height]).toEqual(arch);
    expect(box(app.ridge).height).toBe(ridge);
    // The ridgeline reaches both edges and ends 2 px below the block, which cuts it off.
    expect([box(app.ridge).left, box(app.ridge).right]).toEqual([block.left, block.right]);
    expect(box(app.ridge).bottom - block.bottom).toBe(2);
    expect(style(app.block).overflow).toBe('hidden');
    expect([block.left, block.width]).toEqual([0, document.documentElement.clientWidth]);
    // The arch stands on the block's edge.
    expect(box(app.arch).bottom).toBeCloseTo(block.bottom, 1);

    const last = app.find('[data-strip]');
    expect([box(last).height, box(last).bottom - block.bottom, box(last).width]).toEqual([strip, 0, block.width]);
    expect(style(last).backgroundColor).toBe(c.pagePublic);

    if (below !== null) {
      const button = app.links()[0]!;
      expect(block.bottom - box(button).bottom).toBeCloseTo(below, 1);
    }
  });
}

test('the desktop heading stops growing at 76 px, at about 1408 px', async () => {
  const sizeAt = async (width: number) => {
    const app = await open(width);
    const size = parseFloat(style(app.find('h1')).fontSize);
    await app.screen.unmount();
    return size;
  };

  expect(await sizeAt(1400)).toBeCloseTo(75.6, 1);
  expect(await sizeAt(1408)).toBeCloseTo(76, 1);
});

test('the desktop has two equal columns in the 1240 px column, with the arch centered in the second', async () => {
  for (const [width, left] of [
    [1280, 44],
    [1440, 124],
    [1920, 364],
  ] as const) {
    const app = await open(width);
    const scroll = width - document.documentElement.clientWidth;
    const h1 = box(app.find('h1'));
    const arch = box(app.arch);

    // A scroll bar moves the centered column by half its width.
    expect(h1.left + scroll / 2, `${width} px`).toBeCloseTo(left, 0);
    expect(h1.width).toBeCloseTo(560, 0);
    // 72 px between the columns, and 50 px at each side of the arch.
    expect(arch.left - h1.right).toBeCloseTo(72 + 50, 0);
    expect(h1.top - box(app.block).top).toBeGreaterThan(56);
    await app.screen.unmount();
  }
});

test('the tablet has the text, then the arch in a column of 300 px', async () => {
  const app = await open(834);
  const h1 = box(app.find('h1'));
  const arch = box(app.arch);

  expect(h1.left).toBe(32);
  expect(arch.left - h1.right).toBe(36);
  expect(box(app.block).right - arch.right).toBe(32);
  expect(box(app.find('p')).top - box(app.block).top).toBe(36);
});

test('a phone centers the arch 32 px below the paragraph', async () => {
  const app = await open(390);
  const h1 = box(app.find('h1'));
  const paragraph = box(app.find('h1 + p'));
  const arch = box(app.arch);

  expect([h1.left, h1.top - box(app.block).top]).toEqual([20, 28]);
  expect(paragraph.top - h1.bottom).toBeCloseTo(14, 1);
  expect(arch.top - paragraph.bottom).toBeCloseTo(32, 1);
  expect(arch.left).toBeCloseTo(box(app.block).right - arch.right, 1);
});

test('the words have the sizes, gaps and colors of the contract', async () => {
  const app = await open(1440);
  const eyebrow = app.find('p');
  const h1 = app.find('h1');
  const paragraph = app.find('h1 + p');
  const [main, second] = app.links() as [HTMLAnchorElement, HTMLAnchorElement];

  expect(textStyle(eyebrow)).toEqual(['18px', '500', '27px', 'normal', c.gold]);
  expect(textStyle(h1)).toEqual(['76px', '700', '77.52px', '-2.66px', c.white]);
  expect(style(h1).fontFamily).toContain('Red Hat Display');
  expect(style(h1).textWrap).toBe('balance');
  expect(textStyle(paragraph)).toEqual(['19px', '400', '29.45px', 'normal', c.onNavy]);
  expect(box(paragraph).width).toBe(480);
  expect(style(app.block).backgroundColor).toBe(c.navy);
  expect(box(h1).top - box(eyebrow).bottom).toBeCloseTo(24, 1);
  expect(box(paragraph).top - box(h1).bottom).toBeCloseTo(24, 1);
  // The gap of 24 px, and 8 px more above the buttons.
  expect(box(main).top - box(paragraph).bottom).toBeCloseTo(32, 1);
  expect(box(second).left - box(main).right).toBe(12);
  expect([box(main).height, box(second).height]).toEqual([54, 54]);
  expect([style(main).backgroundColor, style(main).color]).toEqual([c.gold, c.ink]);
  expect([style(second).borderTopColor, style(second).color]).toEqual([c.borderOnNavy, c.white]);
  expect(style(main).getPropertyValue('--focus-color')).toBe(style(app.block).getPropertyValue('--color-focus-navy'));
});

test('the tablet and the phone have their own text sizes', async () => {
  const tablet = await open(834);
  expect(textStyle(tablet.find('h1')).slice(0, 4)).toEqual(['58px', '700', '59.16px', '-2.03px']);
  expect(textStyle(tablet.find('h1 + p')).slice(0, 3)).toEqual(['18px', '400', '27.9px']);
  expect(box(tablet.find('h1 + p')).width).toBe(420);
  await tablet.screen.unmount();

  const phone = await open(390);
  expect(textStyle(phone.find('h1')).slice(0, 4)).toEqual(['44px', '700', '45.32px', '-1.54px']);
  expect(textStyle(phone.find('h1 + p')).slice(0, 3)).toEqual(['17px', '400', '25.5px']);
});

test('the ridgeline lies in front of the arch and behind the text', async () => {
  const app = await open(834);
  // It ignores the pointer. With that turned around, the browser names what is in front.
  expect(style(app.ridge).pointerEvents).toBe('none');
  app.ridge.style.pointerEvents = 'auto';
  const at = (x: number, y: number) => document.elementFromPoint(x, y);
  const arch = box(app.arch);
  const button = box(app.links()[0]!);

  app.block.scrollIntoView({ block: 'end' });
  const archNow = box(app.arch);
  expect(app.ridge.contains(at(archNow.left + arch.width / 2, archNow.bottom - 20))).toBe(true);
  const buttonNow = box(app.links()[0]!);
  // The top edge of the ridgeline's space reaches 2 px into the button.
  expect(app.links()[0]!.contains(at(buttonNow.left + button.width / 2, buttonNow.bottom - 1))).toBe(true);
});

test('with text at 200% nothing runs off a narrow screen or lies under the arch', async () => {
  for (const width of [320, 768]) {
    const app = await open(width);
    document.documentElement.style.fontSize = '200%';
    const arch = box(app.arch);
    for (const element of app.block.querySelectorAll('h1, p, a, img')) {
      const part = box(element);
      expect(part.right, `${width} px, ${element.tagName}`).toBeLessThanOrEqual(box(app.block).right + 0.5);
      if (element.tagName === 'IMG') continue;
      expect(element.scrollWidth, `${width} px, ${element.tagName}`).toBeLessThanOrEqual(element.clientWidth + 1);
      const apart = part.bottom <= arch.top || part.right <= arch.left || part.left >= arch.right;
      expect(apart, `${width} px, ${element.tagName} beside the arch`).toBe(true);
    }
    document.documentElement.style.fontSize = '';
    await app.screen.unmount();
  }
});

for (const width of [390, 834, 1440]) {
  test(`axe finds nothing at ${width} px`, async () => {
    const app = await open(width);

    const { violations } = await axe.run(app.block, { rules: { region: { enabled: false } } });

    expect(violations.map((violation) => violation.id)).toEqual([]);
  });
}

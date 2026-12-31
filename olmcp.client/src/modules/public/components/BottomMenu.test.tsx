import '../../../index.css';

import axe from 'axe-core';
import { createMemoryRouter, Outlet } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { afterEach, expect, test } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import * as c from '../../../../test/contract';
import { highContrast, systemColor } from '../../../../test/highContrast';
import { BottomMenu } from './BottomMenu';

const five = ['Home', 'Mass', 'News', 'Bulletin', 'More'];

afterEach(async () => {
  document.documentElement.style.fontSize = '';
  await highContrast(false);
});

function Layout() {
  return (
    <>
      <main>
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
  const menu = screen.getByRole('navigation', { name: 'Sections' });
  const element = menu.element();
  // The shared mouse can rest on an item, which would change its color.
  await userEvent.unhover(element);
  const items = () => [...element.querySelectorAll<HTMLElement>('a, button')];
  return {
    screen,
    router,
    menu,
    element,
    items,
    item: (name: string) => {
      const found = items().find((item) => item.textContent === name);
      if (!found) throw new Error(`no item ${name}`);
      return found;
    },
  };
}

const box = (element: Element) => element.getBoundingClientRect();
const style = (element: Element) => getComputedStyle(element);
const marked = (items: Element[]) =>
  items.filter((item) => item.hasAttribute('aria-current')).map((i) => i.textContent);
const words = (item: Element) => {
  const range = document.createRange();
  range.selectNodeContents(item.querySelector('span')!);
  return range.getBoundingClientRect();
};

test('the menu named "Sections" holds Home, Mass, News, Bulletin and More, in this order', async () => {
  const app = await open();

  await expect.element(app.menu).toBeVisible();
  expect(app.items().map((item) => item.textContent)).toEqual(five);
  expect(app.items().map((item) => item.tagName)).toEqual(['A', 'A', 'A', 'A', 'BUTTON']);
  expect(
    app
      .items()
      .slice(0, 4)
      .map((item) => item.getAttribute('href')),
  ).toEqual(['/', '/mass-times', '/news', '/bulletin-board']);
  expect(app.item('More').getAttribute('type')).toBe('button');
  await expect.element(app.screen.getByRole('button', { name: 'More' })).toHaveAttribute('aria-expanded', 'false');
});

test('each item has its icon of 22 px above its word, hidden from screen readers', async () => {
  const app = await open();
  const icons = app.items().map((item) => item.querySelector('svg')!);

  expect(icons.map((icon) => [...icon.classList].find((name) => name.startsWith('lucide-')))).toEqual([
    'lucide-house',
    'lucide-clock',
    'lucide-newspaper',
    'lucide-file',
    'lucide-ellipsis',
  ]);
  expect(icons.map((icon) => icon.getAttribute('stroke-width'))).toEqual(['1.9', '1.9', '1.9', '1.9', '3.4']);
  for (const [index, icon] of icons.entries()) {
    expect([box(icon).width, box(icon).height]).toEqual([22, 22]);
    expect(icon.getAttribute('aria-hidden')).toBe('true');
    const item = app.items()[index]!;
    expect(words(item).top - box(icon).bottom).toBeGreaterThanOrEqual(2);
    expect(words(item).top - box(icon).bottom).toBeLessThanOrEqual(5);
    expect(style(item).rowGap).toBe('3px');
  }
});

test('the menu is white with a top line, padded 4 6 8, and stays at the bottom of the screen', async () => {
  const app = await open();
  const nav = style(app.element);

  expect(nav.backgroundColor).toBe(c.white);
  expect([nav.borderTopWidth, nav.borderTopColor]).toEqual(['1px', c.borderPanel]);
  expect(nav.padding).toBe('4px 6px 8px');
  expect(style(app.element.parentElement!).position).toBe('fixed');
  expect([box(app.element).left, box(app.element).right, box(app.element).bottom]).toEqual([0, 390, 844]);
  // The line, the padding and one row of 60 px.
  expect(box(app.element).height).toBe(73);
});

test.for([320, 390, 767])(
  'at %i px the five items are equal, at least 60 px high, with room for the words',
  async (width) => {
    // The current item is bold, and "Bulletin" is the longest word.
    const app = await open('/bulletin-board', width, 700);
    const boxes = app.items().map(box);

    for (const [index, item] of app.items().entries()) {
      expect(boxes[index]!.width).toBeCloseTo((width - 12) / 5, 0);
      expect(boxes[index]!.height).toBeGreaterThanOrEqual(60);
      expect(boxes[index]!.top).toBe(boxes[0]!.top);
      // Letters are a little wider on some systems.
      expect(boxes[index]!.width - words(item).width).toBeGreaterThan(5);
    }
  },
);

test('the words are 13 px, medium and grey, and bold and blue on the current page', async () => {
  const app = await open('/news');

  for (const name of five) {
    const item = app.item(name);
    const current = name === 'News';
    expect([style(item).fontSize, style(item).fontWeight]).toEqual(['13px', current ? '700' : '500']);
    expect(style(item).color).toBe(current ? c.primary : 'rgb(70, 83, 111)');
    expect(style(item).fontFamily).toContain('Red Hat Text');
  }
});

test.for(['Mass', 'More'])('"%s" turns blue under the pointer', async (name) => {
  const app = await open();
  const item = app.item(name);

  await userEvent.hover(item);

  await expect.poll(() => style(item).color).toBe(c.primary);
  await userEvent.unhover(app.element);
});

test('"More" is yellow with dark words while its sheet is open, also under the pointer', async () => {
  const app = await open();
  const more = app.item('More');
  const look = () => [style(more).backgroundColor, style(more).color];
  const closed = look();

  await userEvent.click(more);
  await expect.element(app.screen.getByRole('button', { name: 'More' })).toHaveAttribute('aria-expanded', 'true');
  await expect.poll(look).toEqual([c.gold, c.ink]);
  await userEvent.unhover(app.element);
  await expect.poll(look).toEqual([c.gold, c.ink]);

  await userEvent.click(more);
  await userEvent.unhover(app.element);
  await expect.poll(look).toEqual(closed);
});

test.for([
  ['/', ['Home']],
  ['/mass-times', ['Mass']],
  ['/news', ['News']],
  ['/bulletin-board', ['Bulletin']],
  ['/privacy', []],
  ['/about', []],
  ['/no-such-page', []],
] as const)('at %s these items are marked as the current page: %o', async ([address, current]) => {
  const app = await open(address);

  expect(marked(app.items())).toEqual(current);
});

test('Tab goes from the items into "More", and from "More" into the first link of its sheet', async () => {
  const app = await open();
  app.item('Home').focus();

  for (const name of ['Mass', 'News', 'Bulletin', 'More']) {
    await userEvent.tab();
    await expect.element(app.item(name)).toHaveFocus();
  }
  // Gold is for navy only.
  expect(style(app.item('More')).outlineColor).toBe(c.primary);
  await userEvent.keyboard('{Enter}');
  await expect.element(app.screen.getByRole('button', { name: 'More' })).toHaveAttribute('aria-expanded', 'true');
  await expect.element(app.item('More')).toHaveFocus();

  await userEvent.tab();

  await expect.element(app.screen.getByRole('link', { name: 'Sacraments' })).toHaveFocus();
});

// Each item whose word is cut, broken or outside the screen, which lies over another one, or whose word nearly
// touches the next one.
function spoiled(items: HTMLElement[]) {
  const boxes = items.map(box);
  const texts = items.map(words);
  return items.flatMap((item, index) => {
    const own = boxes[index]!;
    const text = texts[index]!;
    const faults = {
      cut: text.left < own.left - 0.5 || text.right > own.right + 0.5 || text.bottom > own.bottom + 0.5,
      // Whole words: each stays on one line.
      broken: text.height >= 2 * parseFloat(style(item).fontSize),
      outside: own.left < 0 || own.right > window.innerWidth || own.bottom > window.innerHeight,
      crowded: texts.some((other, at) => at > index && other.top === text.top && other.left - text.right < 3.5),
      covered: boxes
        .slice(index + 1)
        .some(
          (other) =>
            own.right > other.left + 0.5 &&
            other.right > own.left + 0.5 &&
            own.bottom > other.top + 0.5 &&
            other.bottom > own.top + 0.5,
        ),
    };
    return Object.entries(faults).flatMap(([fault, found]) => (found ? [`${item.textContent}: ${fault}`] : []));
  });
}

test.for(['125%', '150%', '157%', '165%', '175%', '200%'])(
  'with text at %s on a 320 px screen no word is cut off or runs into the next one',
  async (size) => {
    document.documentElement.style.fontSize = size;
    for (const address of ['/', '/bulletin-board']) {
      const app = await open(address, 320, 640);
      expect(spoiled(app.items())).toEqual([]);
      // The room below the content is 5.5 rem.
      expect(box(app.element).height).toBeLessThanOrEqual((parseFloat(size) / 100) * 88);
      await app.screen.unmount();
    }
  },
);

// A part alone has no heading and not all landmarks of a page.
async function axeFindings() {
  const { violations } = await axe.run(document.body);
  return violations.map((violation) => violation.id).filter((id) => !['region', 'page-has-heading-one'].includes(id));
}

test('axe finds nothing, with the sheet closed and open', async () => {
  const app = await open('/news');

  expect(await axeFindings()).toEqual([]);
  await app.screen.getByRole('button', { name: 'More' }).click();
  await expect.element(app.screen.getByRole('navigation', { name: 'More' })).toBeVisible();
  expect(await axeFindings()).toEqual([]);
});

const lined = (items: Element[]) =>
  items.filter((item) => style(item).borderTopColor !== systemColor('Canvas')).map((item) => item.textContent);

test('in high contrast a line stands around the current page and the open "More" (D-381)', async () => {
  const app = await open('/news', 320);
  const row = () => app.items().map((item) => box(item).top);
  expect(app.items().map((item) => style(item).borderTopWidth)).toEqual(Array(5).fill('0px'));

  await highContrast(true);

  const before = row();
  // One row, also on a narrow phone.
  expect(new Set(before).size).toBe(1);
  expect(app.items().map((item) => style(item).borderTopWidth)).toEqual(Array(5).fill('1px'));
  expect(lined(app.items())).toEqual(['News']);
  await userEvent.click(app.item('More'));
  expect(lined(app.items())).toEqual(['News', 'More']);
  // The line takes no new room, so nothing jumps.
  expect(row()).toEqual(before);
});

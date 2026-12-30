import '../../../index.css';

import axe from 'axe-core';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { afterEach, expect, test } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import * as c from '../../../../test/contract';
import { highContrast, systemColor } from '../../../../test/highContrast';
import { AdminSidebar } from './AdminSidebar';

const desktop = [1440, 900] as const;
const tablet = [834, 1000] as const;

const names = [
  'Dashboard',
  'Parish Information',
  'Pages and Links',
  'Mass Schedule',
  'News and Bulletin Board',
  'Weekly Bulletins (PDF)',
  'Users and Roles',
];
const bottom = ['View public site', 'Sign out'];
const short = ['Home', 'Parish', 'Pages', 'Mass', 'News', 'Bulletins', 'Users', 'View site', 'Sign out'];
const spoken = ['Home, Dashboard', ...names.slice(1), 'View site, public', 'Sign out'];
const addresses = [
  '/admin',
  '/admin/parish-information',
  '/admin/pages-and-links',
  '/admin/mass-schedule',
  '/admin/news-and-bulletin-board',
  '/admin/weekly-bulletins',
  '/admin/users-and-roles',
  '/',
  '/sign-out',
];

afterEach(async () => {
  window.scrollTo(0, 0);
  await highContrast(false);
});

async function open([width, height]: readonly [number, number], address = '/admin') {
  await page.viewport(width, height);
  const element = (
    <div className="surface-admin flex">
      <AdminSidebar strip={width < 1280} />
      {/* A long page beside it. */}
      <main className="h-500 grow" />
    </div>
  );
  const router = createMemoryRouter([{ path: '*', element }], { initialEntries: [address] });
  const screen = await render(<RouterProvider router={router} />);
  await c.fontsReady();
  const bar = screen.getByRole('banner').element();
  // The shared mouse can rest on a link, which would change its color.
  await userEvent.unhover(bar);
  const links = () => [...bar.querySelectorAll('a')];
  return { screen, router, bar, links, link: (name: string) => screen.getByRole('link', { name, exact: true }) };
}

const style = (element: Element) => getComputedStyle(element);
const box = (element: Element) => element.getBoundingClientRect();
const words = (element: Element) => (element.textContent ?? '').replace(/\s+/g, ' ').trim();
const icon = (element: Element) => {
  const svg = element.querySelector('svg');
  if (!svg) throw new Error('no icon');
  return svg;
};
const within = (element: Element, selector: string) => {
  const found = element.querySelector(selector);
  if (!found) throw new Error(`nothing matches ${selector}`);
  return found;
};
// The space between two boxes, from the first down to the next.
const below = (first: Element, next: Element) => box(next).top - box(first).bottom;

test('the desktop sidebar is 280 px of white with a line at its right, and keeps its own space', async () => {
  const { bar } = await open(desktop);
  const s = style(bar);

  expect(box(bar).width).toBe(280);
  expect(s.backgroundColor).toBe(c.white);
  expect([s.borderRightWidth, s.borderRightColor]).toEqual(['1px', c.borderPanel]);
  expect(s.padding).toBe('24px 16px');
  expect(s.rowGap).toBe('28px');
});

test('the brand is the mark, "OLMC Admin" and "Parish website"', async () => {
  const { screen, bar } = await open(desktop);
  const name = screen.getByText('OLMC Admin', { exact: true }).element();
  const site = screen.getByText('Parish website', { exact: true }).element();
  const mark = within(bar, 'svg');
  const brand = mark.parentElement!;

  expect([box(mark).width, box(mark).height]).toEqual([40, 40]);
  expect(style(within(mark, 'circle')).stroke).toBe(c.navy);
  expect(style(within(mark, 'line')).stroke).toBe(c.primary);
  expect([style(brand).paddingLeft, style(brand).columnGap]).toEqual(['8px', '12px']);
  expect([style(name).fontSize, style(name).fontWeight, style(name).lineHeight]).toEqual(['18px', '700', '22.5px']);
  expect(style(name).fontFamily).toContain('Red Hat Display');
  expect(style(name).color).toBe(c.ink);
  expect([style(site).fontSize, style(site).color]).toEqual(['14px', c.textSecondary]);
});

test('the menu "Admin" holds the seven items in order, and the bottom group the other two', async () => {
  const { screen, links } = await open(desktop);
  const menu = screen.getByRole('navigation', { name: 'Admin' }).element();

  expect([...menu.querySelectorAll('a')].map(words)).toEqual(names);
  expect(links().map(words)).toEqual([...names, ...bottom]);
  expect(links().map((link) => link.getAttribute('href'))).toEqual(addresses);
  // On desktop the words that are seen are the name.
  expect(links().map((link) => link.getAttribute('aria-label'))).toEqual(links().map(() => null));
});

test('a desktop item has the size, gaps, icon and words of the contract', async () => {
  const { links } = await open(desktop);
  const [, parish, pages] = links();
  const s = style(parish!);
  const drawing = icon(parish!);

  expect(box(parish!).height).toBe(46);
  expect([s.paddingLeft, s.paddingRight, s.borderRadius, s.columnGap]).toEqual(['14px', '14px', '10px', '12px']);
  expect([s.fontSize, s.fontWeight]).toEqual(['15px', '500']);
  expect([box(drawing).width, box(drawing).height]).toEqual([20, 20]);
  expect(drawing.getAttribute('stroke-width')).toBe('1.9');
  expect(drawing.getAttribute('aria-hidden')).toBe('true');
  expect(below(parish!, pages!)).toBe(4);
});

test('the bottom group sits at the bottom, under a line, 12 px above its items', async () => {
  const { bar, links } = await open(desktop);
  const [view, out] = links().slice(7);
  const group = view!.closest('ul')!;

  expect([style(group).borderTopWidth, style(group).borderTopColor]).toEqual(['1px', c.divider]);
  expect(style(group).paddingTop).toBe('12px');
  expect(box(group).bottom).toBe(box(bar).bottom - 24);
  expect(below(view!, out!)).toBe(0);
  expect(box(view!).height).toBe(46);
});

test('the current item is marked, by look and for screen readers', async () => {
  const app = await open(desktop);
  const dashboard = app.link('Dashboard').element();
  const parish = app.link('Parish Information').element();

  expect(c.paint(dashboard)).toEqual({ fill: c.paleBlue, text: c.primarySmall });
  expect(style(dashboard).fontWeight).toBe('600');
  expect(dashboard.getAttribute('aria-current')).toBe('page');
  expect(c.paint(parish)).toEqual({ fill: c.clear, text: c.textNavAdmin });
  expect(parish.getAttribute('aria-current')).toBeNull();

  await app.router.navigate('/admin/parish-information');

  // Only its own page marks an item: "Dashboard" is not current below "/admin".
  await expect.element(app.link('Parish Information')).toHaveAttribute('aria-current', 'page');
  await expect.element(app.link('Dashboard')).not.toHaveAttribute('aria-current');
});

test('an item fills on hover, and the current one stays as it is', async () => {
  const app = await open(desktop);
  const parish = app.link('Parish Information');
  const dashboard = app.link('Dashboard');

  await userEvent.hover(parish);
  expect(c.paint(parish.element()).fill).toBe(c.pageAdmin);
  await userEvent.hover(dashboard);
  expect(c.paint(dashboard.element())).toEqual({ fill: c.paleBlue, text: c.primarySmall });
  await userEvent.unhover(dashboard);
});

test('the tablet strip is 96 px, with the logo that screen readers call "OLMC Admin"', async () => {
  const { screen, bar } = await open(tablet);
  const s = style(bar);
  const logo = screen.getByText('OLMC Admin', { exact: true }).element().parentElement!;

  expect(box(bar).width).toBe(96);
  expect(s.padding).toBe('20px 8px 16px');
  expect(s.rowGap).toBe('22px');
  expect([s.borderRightWidth, s.borderRightColor]).toEqual(['1px', c.borderPanel]);
  expect(box(within(logo, 'svg')).width).toBe(40);
  expect(bar.textContent).not.toContain('Parish website');
});

test('a tablet item is an icon over a short word', async () => {
  const { links } = await open(tablet);
  const [home, parish] = links();
  const s = style(parish!);
  const drawing = icon(parish!);
  const label = within(parish!, 'span');

  expect(links().map(words)).toEqual(short);
  expect(links().every((link) => box(link).height >= 62)).toBe(true);
  expect([s.borderRadius, s.rowGap, s.flexDirection]).toEqual(['12px', '4px', 'column']);
  expect([s.fontSize, s.lineHeight, s.fontWeight]).toEqual(['13px', '15.6px', '500']);
  expect([box(drawing).width, drawing.getAttribute('stroke-width')]).toEqual([23, '1.9']);
  expect(below(drawing, label)).toBe(4);
  expect(below(home!, parish!)).toBe(6);
  expect(style(home!).fontWeight).toBe('600');
  expect(c.paint(home!)).toEqual({ fill: c.paleBlue, text: c.primarySmall });
  // Every word fits the strip.
  expect(links().every((link) => link.scrollWidth <= link.clientWidth)).toBe(true);
});

test('the tablet bottom group sits under a line, 10 px above its items, with 4 px between them', async () => {
  const { bar, links } = await open(tablet);
  const [view, out] = links().slice(7);
  const group = view!.closest('ul')!;

  expect([style(group).borderTopWidth, style(group).paddingTop]).toEqual(['1px', '10px']);
  expect(below(view!, out!)).toBe(4);
  expect(box(group).bottom).toBe(box(bar).bottom - 16);
});

test('on a tablet screen readers hear the full names, two of them with the seen words first', async () => {
  const app = await open(tablet);

  expect(app.links().map((link) => link.getAttribute('aria-label') ?? words(link))).toEqual(spoken);
  for (const name of spoken) await expect.element(app.link(name)).toBeInTheDocument();
  // "Weekly Bulletins (PDF)" holds the seen word, but does not start with it. The contract keeps the full name.
  const notFirst = app.links().flatMap((link, index) => {
    const name = link.getAttribute('aria-label') ?? words(link);
    expect(name).toContain(short[index]);
    return name.startsWith(short[index]!) ? [] : [short[index]];
  });
  expect(notFirst).toEqual(['Bulletins']);
});

// The desktop sidebar is about 595 px high, so it first scrolls below that.
test.for([
  [1440, 600, false],
  [1440, 400, true],
  [834, 600, true],
  [834, 400, true],
] as const)(
  'at %i by %i all nine items are reached inside it, and the page does not move',
  async ([width, height, scrolls]) => {
    const { bar, links } = await open([width, height]);

    expect(box(bar).height).toBe(height);
    expect(style(bar).overflowY).toBe('auto');
    expect(style(bar).overscrollBehaviorY).toBe('contain');
    expect(bar.scrollHeight > height).toBe(scrolls);
    for (const link of links()) {
      link.scrollIntoView({ block: 'nearest' });
      expect(box(link).top).toBeGreaterThanOrEqual(0);
      expect(box(link).bottom).toBeLessThanOrEqual(height);
    }
    expect(window.scrollY).toBe(0);
  },
);

for (const size of [desktop, tablet]) {
  test(`at ${size[0]} px it stays in view while the page scrolls`, async () => {
    const { bar } = await open(size);

    window.scrollTo(0, 600);

    expect(window.scrollY).toBe(600);
    expect([box(bar).top, box(bar).height]).toEqual([0, size[1]]);
  });

  test(`at ${size[0]} px axe finds nothing`, async () => {
    await open(size);

    const { violations } = await axe.run(document.body);

    expect(violations.map((violation) => violation.id)).toEqual([]);
  });
}

const lined = (items: Element[]) =>
  items.filter((item) => style(item).borderTopColor !== systemColor('Canvas')).map((item) => item.textContent);

test.for([
  { size: desktop, name: 'Mass Schedule' },
  { size: tablet, name: 'Mass' },
])('at $size.0 px in high contrast a line stands around the current page (D-381)', async ({ size, name }) => {
  const app = await open(size, '/admin/mass-schedule');
  expect(app.links().map((link) => style(link).borderTopWidth)).toEqual(Array(9).fill('0px'));

  await highContrast(true);

  expect(app.links().map((link) => style(link).borderTopWidth)).toEqual(Array(9).fill('1px'));
  expect(lined(app.links())).toEqual([name]);
});

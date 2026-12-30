// The running site against the numbers of the design contract (03-UI-SPEC.md), at a phone, a tablet and a
// desktop. Every number here is from the contract or from a later ruling of the owner, none from the code.
import type { Locator, Page } from '@playwright/test';

import { atEach, everything } from './support/pages';
import { fontsThere, layoutsHere, screens } from './support/screens';
import { expect, test } from './support/watch';

const color = {
  navy: '#0b1b45',
  ink: '#0b1736',
  primary: '#2446e0',
  'primary-small': '#1f3dc4',
  gold: '#ffc857',
  'page-public': '#f7f9fd',
  'page-admin': '#f1f4fb',
  surface: '#ffffff',
  'pale-blue': '#e4ecff',
  'text-secondary': '#51607f',
  'text-body': '#3d4b69',
  'text-nav-admin': '#33415f',
  'text-tab': '#46536f',
  'on-navy': '#d5def8',
  'on-navy-small': '#c3d0f5',
  'border-panel': '#dce3f0',
  divider: '#e6ecf8',
  'divider-navy': '#263a75',
  'border-input': '#7886a6',
  'border-on-navy': '#6f86cc',
  'ridge-back': '#1c3789',
  error: '#b3261e',
} as const;

type Color = keyof typeof color;
type Line = readonly [width: number, color: Color];

/** What of a part is compared. Lengths are in px, `lineHeight` is times the size and `tracking` is in em. */
type Look = {
  color?: Color;
  fill?: Color;
  font?: 'Display' | 'Text' | 'device';
  size?: number;
  weight?: number;
  lineHeight?: number;
  tracking?: number;
  width?: number;
  height?: number;
  radius?: number;
  padding?: string;
  paddingTop?: number;
  paddingLeft?: number;
  marginTop?: number;
  rowGap?: number;
  columnGap?: number;
  lineTop?: Line;
  lineRight?: Line;
  lineBottom?: Line;
  border?: Line;
  underlined?: boolean;
};

type Range = 'phone' | 'tablet' | 'desktop';
/** `low` is for screens below 500 px in height. */
type Part = { name: string; on: (page: Page) => Locator; all?: Look; low?: Look } & Partial<Record<Range, Look>>;

const rgb = (name: Color) => {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(color[name].slice(at, at + 2), 16));
  return `rgb(${r}, ${g}, ${b})`;
};
// Each browser keeps a length in small steps of its own, so a twentieth of a pixel is no difference.
const same = (value: number, wish: number) => Math.abs(value - wish) <= 0.05;
const near = (value: number, wish: unknown) => (typeof wish === 'number' && same(value, wish) ? wish : value);
const nearAll = (value: string, wishes: string[]) =>
  value
    .split(' ')
    .map((one, at) => (same(parseFloat(one), parseFloat(wishes[at] ?? '')) ? wishes[at] : one))
    .join(' ');

const line = ([width, name]: Line) => `${width}px ${rgb(name)}`;
const fontNames = { Display: 'Red Hat Display Variable', Text: 'Red Hat Text Variable', device: 'system-ui' };

// The values as the browser gives them.
function wanted({ color: ink, fill, font, lineHeight, tracking, lineTop, lineRight, lineBottom, border, ...as }: Look) {
  const size = as.size ?? 0;
  const found: Record<string, unknown> = { ...as };
  if (ink) found.color = rgb(ink);
  if (fill) found.fill = rgb(fill);
  if (font) found.font = fontNames[font];
  if (lineHeight !== undefined) found.lineHeight = lineHeight * size;
  if (tracking !== undefined) found.tracking = tracking * size;
  for (const [key, value] of Object.entries({ lineTop, lineRight, lineBottom, border })) {
    if (value) found[key] = line(value);
  }
  return found;
}

// The same values of the part on screen. A length that is near enough is given as the wanted one.
async function seen(part: Locator, expected: Record<string, unknown>) {
  const all = await part.evaluate((element) => {
    const style = getComputedStyle(element);
    const box = element.getBoundingClientRect();
    return {
      color: style.color,
      fill: style.backgroundColor,
      font: style.fontFamily.split(',')[0]!.replaceAll('"', ''),
      size: style.fontSize,
      weight: style.fontWeight,
      lineHeight: style.lineHeight,
      tracking: style.letterSpacing,
      width: String(box.width),
      height: String(box.height),
      radius: style.borderTopLeftRadius,
      padding: style.padding,
      paddingTop: style.paddingTop,
      paddingLeft: style.paddingLeft,
      marginTop: style.marginTop,
      rowGap: style.rowGap,
      columnGap: style.columnGap,
      lineTop: `${style.borderTopWidth} ${style.borderTopColor}`,
      lineRight: `${style.borderRightWidth} ${style.borderRightColor}`,
      lineBottom: `${style.borderBottomWidth} ${style.borderBottomColor}`,
      border: `${style.borderTopWidth} ${style.borderTopColor}`,
      underlined: String(style.textDecorationLine === 'underline'),
    };
  });
  const texts = new Set(['color', 'fill', 'font', 'lineTop', 'lineRight', 'lineBottom', 'border']);
  return Object.fromEntries(
    Object.entries(expected).map(([key, wish]) => {
      const value = new Map(Object.entries(all)).get(key)!;
      if (texts.has(key)) return [key, value];
      if (key === 'underlined') return [key, value === 'true'];
      if (typeof wish === 'string') return [key, nearAll(value, wish.split(' '))];
      return [key, near(parseFloat(value) || 0, wish)];
    }),
  );
}

const banner = (page: Page) => page.getByRole('banner');
const main = (page: Page) => page.getByRole('main');
const title = (page: Page) => page.getByRole('heading', { level: 1 });
const around = (part: Locator) => part.locator('xpath=..');
const link = (within: Locator, name: string) => within.getByRole('link', { name, exact: true });
const words = (within: Locator | Page, text: string) => within.getByText(text, { exact: true });

const identity = (page: Page) => banner(page).getByRole('link', { name: /^Our Lady of/ });
const menuButton = (page: Page) => banner(page).getByRole('button', { name: 'Menu' });
const giveOnline = (page: Page) => link(banner(page), 'Give Online');

// The look of a title of a public page.
const pageTitle = {
  all: { font: 'Display', weight: 700, color: 'ink' },
  phone: { size: 32, lineHeight: 1.15, tracking: -0.02 },
  tablet: { size: 40, lineHeight: 1.1, tracking: -0.03 },
  desktop: { size: 46, lineHeight: 1.1, tracking: -0.03 },
} as const;
const bodyText = {
  all: { font: 'Text', weight: 400, color: 'text-body', lineHeight: 1.5 },
  phone: { size: 16 },
  tablet: { size: 17 },
  desktop: { size: 17 },
} as const;
const mainButton: Look = {
  fill: 'primary',
  color: 'surface',
  font: 'Text',
  size: 15,
  weight: 600,
  height: 44,
  radius: 10,
};
const rowOnNavy: Look = { font: 'Text', size: 16, weight: 600, color: 'surface' };

const sidebarItem: Look = {
  font: 'Text',
  size: 15,
  weight: 500,
  color: 'text-nav-admin',
  height: 46,
  radius: 10,
  paddingLeft: 14,
  columnGap: 12,
};

const header: Part[] = [
  { name: 'header', on: banner, all: { fill: 'navy', color: 'surface' } },
  {
    name: 'header column',
    on: (page) => banner(page).locator(':scope > div'),
    phone: { padding: '0px 20px' },
    tablet: { padding: '0px 32px' },
    desktop: { padding: '0px 24px', width: 1240 },
  },
  {
    name: 'header row',
    on: (page) => around(identity(page)),
    phone: { padding: '14px 0px' },
    tablet: { padding: '20px 0px' },
    desktop: { padding: '20px 0px' },
  },
  { name: 'identity', on: identity, all: { columnGap: 12 } },
  {
    name: 'logo mark',
    on: (page) => identity(page).locator('svg'),
    phone: { width: 40, height: 40 },
    tablet: { width: 44, height: 44 },
    desktop: { width: 44, height: 44 },
  },
];

const strip: Part = {
  name: 'strip',
  on: (page) => around(banner(page).getByText(/^Parish office:/)),
  all: {
    font: 'Text',
    size: 14,
    color: 'on-navy-small',
    padding: '12px 0px',
    lineBottom: [1, 'divider-navy'],
    rowGap: 4,
    columnGap: 24,
  },
};

const footer: Part[] = [
  {
    name: 'footer',
    on: (page) => page.getByRole('contentinfo'),
    all: { fill: 'navy', color: 'on-navy', font: 'Text', size: 15, weight: 400 },
  },
  {
    name: 'footer column',
    on: (page) => page.getByRole('contentinfo').locator(':scope > div'),
    phone: { padding: '24px 20px', rowGap: 8, columnGap: 32 },
    tablet: { padding: '24px 32px', rowGap: 8, columnGap: 32 },
    desktop: { padding: '28px 24px', rowGap: 8, columnGap: 32 },
  },
  { name: 'footer list', on: (page) => page.getByRole('list', { name: 'Footer' }), all: { columnGap: 28 } },
  {
    name: 'footer link',
    on: (page) => link(page.getByRole('contentinfo'), 'Privacy'),
    all: { color: 'surface', underlined: true, padding: '10px 0px', height: 44 },
  },
];

type Screen = { thing: string; only?: Range[]; parts: Part[] };

const design: Screen[] = [
  {
    thing: '/news',
    parts: [
      ...header,
      { name: 'page title', on: title, ...pageTitle },
      {
        name: 'page column',
        on: (page) => around(title(page)),
        phone: { padding: '28px 20px 40px' },
        tablet: { padding: '40px 32px 56px' },
        desktop: { padding: '48px 24px 64px' },
      },
      { name: 'page text', on: (page) => words(page, 'This page is not ready yet.'), ...bodyText },
      { name: 'page text, above', on: (page) => words(page, 'This page is not ready yet.'), all: { marginTop: 12 } },
      ...footer,
    ],
  },
  {
    thing: '/news',
    only: ['tablet', 'desktop'],
    parts: [
      strip,
      {
        name: 'name',
        on: (page) => words(banner(page), 'Our Lady of Mt. Carmel'),
        all: { font: 'Display', size: 18, weight: 700, lineHeight: 1.2, tracking: 0, color: 'surface' },
      },
      {
        name: 'word "Parish"',
        on: (page) => words(banner(page), 'Parish'),
        all: { font: 'Text', size: 14, color: 'on-navy-small' },
      },
      {
        name: 'Give Online',
        on: giveOnline,
        all: { fill: 'surface', color: 'navy', weight: 600, radius: 10, padding: '11px 20px' },
        tablet: { size: 16 },
        desktop: { size: 15 },
      },
    ],
  },
  {
    thing: '/news',
    only: ['desktop'],
    parts: [
      {
        name: 'main menu link',
        on: (page) => link(banner(page), 'Mass Times'),
        all: { font: 'Text', size: 15, weight: 500, color: 'surface', paddingTop: 11 },
      },
      {
        name: 'main menu',
        on: (page) => banner(page).getByRole('navigation', { name: 'Main' }).getByRole('list'),
        all: { columnGap: 26 },
      },
    ],
  },
  {
    thing: '/news',
    only: ['tablet'],
    parts: [
      { name: 'Mass Times in the row', on: (page) => link(banner(page), 'Mass Times'), all: rowOnNavy },
      {
        name: 'Mass Times in the row, room',
        on: (page) => link(banner(page), 'Mass Times'),
        all: { padding: '11px 12px' },
      },
      {
        name: 'menu button',
        on: menuButton,
        all: { width: 46, height: 46, radius: 12, fill: 'ridge-back', color: 'surface' },
      },
    ],
  },
  {
    thing: '/news',
    only: ['phone'],
    parts: [
      {
        name: 'name',
        on: (page) => words(banner(page), 'Our Lady of'),
        all: { font: 'Display', size: 17, weight: 700, lineHeight: 1.15, tracking: -0.02, color: 'surface' },
      },
      {
        name: 'menu button',
        on: menuButton,
        all: { width: 44, height: 44, radius: 12, fill: 'ridge-back', color: 'surface' },
      },
      {
        name: 'bottom menu',
        on: (page) => page.getByRole('navigation', { name: 'Sections' }),
        all: { fill: 'surface', lineTop: [1, 'border-panel'], padding: '4px 6px 8px' },
      },
      {
        name: 'bottom menu item',
        on: (page) => link(page.getByRole('navigation', { name: 'Sections' }), 'Home'),
        all: { font: 'Text', size: 13, weight: 500, color: 'text-tab', height: 60, rowGap: 3 },
      },
      {
        name: 'bottom menu item of the open page',
        on: (page) => link(page.getByRole('navigation', { name: 'Sections' }), 'News'),
        all: { size: 13, weight: 700, color: 'primary' },
      },
    ],
  },
  {
    thing: 'header menu, phone',
    only: ['phone'],
    parts: [
      {
        name: 'phone menu row',
        on: (page) => link(banner(page), 'Sacraments'),
        all: { ...rowOnNavy, height: 48 },
      },
    ],
  },
  {
    thing: 'header menu, tablet',
    only: ['tablet'],
    parts: [
      {
        name: 'tablet menu item',
        on: (page) => link(banner(page), 'Sacraments'),
        all: { ...rowOnNavy, padding: '14px 0px' },
      },
    ],
  },
  {
    thing: 'More sheet',
    only: ['phone'],
    parts: [
      {
        name: 'More sheet',
        on: (page) => page.getByRole('navigation', { name: 'More' }),
        all: { fill: 'surface', radius: 20, padding: '14px 20px 8px' },
      },
      {
        name: 'More sheet row',
        on: (page) => link(page.getByRole('navigation', { name: 'More' }), 'About'),
        all: { font: 'Text', size: 16, weight: 600, color: 'ink', height: 48 },
      },
    ],
  },
  {
    thing: '/',
    parts: [
      {
        name: 'welcome heading',
        on: title,
        all: { font: 'Display', weight: 700, color: 'surface', tracking: -0.035 },
        phone: { size: 44, lineHeight: 1.03 },
        tablet: { size: 58, lineHeight: 1.02 },
        // 5.4% of 1440 px is more than the largest size.
        desktop: { size: 76, lineHeight: 1.02 },
      },
      {
        name: 'welcome column',
        on: (page) => around(around(title(page))),
        phone: { padding: '28px 20px 0px' },
        tablet: { padding: '36px 32px 0px' },
        desktop: { padding: '56px 24px 0px' },
      },
      {
        name: 'welcome paragraph',
        on: (page) => main(page).getByText(/^A Catholic community/),
        all: { font: 'Text', weight: 400, color: 'on-navy' },
        phone: { size: 17, lineHeight: 1.5 },
        tablet: { size: 18, lineHeight: 1.55 },
        desktop: { size: 19, lineHeight: 1.55 },
      },
      {
        name: 'arch',
        on: (page) => around(main(page).locator('img')),
        phone: { width: 280, height: 350 },
        tablet: { width: 300, height: 470 },
        desktop: { width: 460, height: 600 },
      },
      {
        name: 'ridgeline',
        on: (page) => main(page).locator('svg:visible').last(),
        phone: { height: 170 },
        tablet: { height: 200 },
        desktop: { height: 250 },
      },
    ],
  },
  {
    thing: '/',
    only: ['tablet', 'desktop'],
    parts: [
      {
        name: 'eyebrow',
        on: (page) => words(main(page), 'Welcome home'),
        all: { font: 'Text', size: 18, weight: 500, color: 'gold' },
      },
      {
        name: 'gold button',
        on: (page) => link(main(page), 'See Mass Times'),
        all: { fill: 'gold', color: 'ink', font: 'Text', size: 16, weight: 700, padding: '15px 26px', radius: 12 },
      },
      {
        name: 'outlined button',
        on: (page) => link(main(page), 'Plan a Visit'),
        all: {
          color: 'surface',
          font: 'Text',
          size: 16,
          weight: 600,
          padding: '14px 24px',
          radius: 12,
          border: [1, 'border-on-navy'],
        },
      },
    ],
  },
  {
    thing: 'not found',
    parts: [
      { name: 'button', on: (page) => link(main(page), 'Go to the home page'), all: mainButton },
      { name: 'button, room', on: (page) => link(main(page), 'Go to the home page'), all: { padding: '0px 20px' } },
      {
        name: 'link under the button',
        on: (page) => link(main(page), 'News'),
        all: { color: 'primary', weight: 600, underlined: true, height: 44 },
      },
    ],
  },
  {
    thing: '/admin',
    parts: [
      {
        name: 'admin heading',
        on: title,
        all: { font: 'Display', size: 34, weight: 700, lineHeight: 1.15, tracking: -0.02 },
        phone: { color: 'surface' },
        tablet: { color: 'ink' },
        desktop: { color: 'ink' },
      },
      {
        name: 'panel',
        on: (page) => around(words(page, 'This page is not ready yet.')),
        all: { fill: 'surface', border: [1, 'border-panel'], radius: 18, paddingTop: 24, paddingLeft: 24 },
      },
      {
        name: 'panel text',
        on: (page) => words(page, 'This page is not ready yet.'),
        all: { font: 'Text', size: 16, color: 'text-body' },
      },
    ],
  },
  {
    thing: '/admin',
    only: ['phone'],
    parts: [
      { name: 'admin header', on: banner, all: { fill: 'navy', paddingTop: 14, paddingLeft: 20 } },
      { name: 'admin logo mark', on: (page) => banner(page).locator('svg').first(), all: { width: 40, height: 40 } },
      {
        name: 'OLMC Admin',
        // The closed side panel says it too.
        on: (page) => words(banner(page), 'OLMC Admin').first(),
        all: { font: 'Display', size: 18, weight: 700, lineHeight: 1.25, tracking: -0.02, color: 'surface' },
      },
      {
        name: 'Parish website',
        on: (page) => words(banner(page), 'Parish website').first(),
        all: { font: 'Text', size: 14, color: 'on-navy-small' },
      },
      {
        name: 'admin menu button',
        on: menuButton,
        all: { width: 44, height: 44, radius: 12, fill: 'ridge-back', color: 'surface' },
      },
    ],
  },
  {
    thing: '/admin',
    only: ['desktop'],
    parts: [
      {
        name: 'sidebar',
        on: banner,
        all: { fill: 'surface', width: 280, lineRight: [1, 'border-panel'], padding: '24px 16px', rowGap: 28 },
      },
      {
        name: 'OLMC Admin',
        on: (page) => words(banner(page), 'OLMC Admin'),
        all: { font: 'Display', size: 18, weight: 700, lineHeight: 1.25, tracking: -0.02, color: 'ink' },
      },
      {
        name: 'Parish website',
        on: (page) => words(banner(page), 'Parish website'),
        all: { font: 'Text', size: 14, color: 'text-secondary' },
      },
      {
        name: 'sidebar item',
        on: (page) => link(banner(page), 'Mass Schedule'),
        all: sidebarItem,
      },
      {
        name: 'sidebar item of the open page',
        on: (page) => link(banner(page), 'Dashboard'),
        all: { fill: 'pale-blue', color: 'primary-small', weight: 600 },
      },
      {
        name: 'work area',
        on: main,
        // At the sides 2.6% of the 1440 px of the window.
        all: { padding: '32px 37.44px 40px' },
      },
    ],
  },
  {
    thing: '/admin',
    only: ['tablet'],
    parts: [
      {
        name: 'strip',
        on: banner,
        all: { fill: 'surface', width: 96, lineRight: [1, 'border-panel'], padding: '20px 8px 16px', rowGap: 22 },
      },
      {
        name: 'strip item',
        on: (page) => link(banner(page), 'Mass Schedule'),
        all: { font: 'Text', size: 13, weight: 500, lineHeight: 1.2, height: 62, radius: 12, rowGap: 4 },
      },
      { name: 'work area', on: main, all: { padding: '28px 28px 32px' } },
    ],
  },
  {
    thing: 'admin menu, phone',
    only: ['phone'],
    parts: [
      {
        name: 'admin side panel',
        on: (page) => page.getByRole('navigation', { name: 'Admin' }),
        all: { fill: 'surface', width: 280, padding: '24px 16px', rowGap: 28 },
      },
      {
        name: 'admin menu item',
        on: (page) => link(banner(page), 'Mass Schedule'),
        all: sidebarItem,
      },
    ],
  },
  {
    thing: 'not found, admin',
    parts: [{ name: 'button', on: (page) => link(main(page), 'Go to the dashboard'), all: mainButton }],
  },
  {
    thing: 'Coming soon',
    parts: [
      { name: 'page', on: (page) => page.locator('body'), all: { fill: 'navy', color: 'surface' } },
      {
        name: 'logo mark',
        on: (page) => main(page).locator('img'),
        phone: { width: 56, height: 56 },
        tablet: { width: 64, height: 64 },
        desktop: { width: 64, height: 64 },
      },
      {
        name: 'heading',
        on: title,
        all: { font: 'Display', weight: 700, color: 'surface' },
        phone: { size: 44 },
        tablet: { size: 58 },
        desktop: { size: 58 },
      },
      {
        name: 'sentence',
        on: (page) => words(page, 'Our new website is coming soon.'),
        all: { font: 'Text', color: 'on-navy' },
        phone: { size: 17, marginTop: 14 },
        tablet: { size: 18, marginTop: 24 },
        desktop: { size: 19, marginTop: 24 },
      },
      {
        name: 'room at the sides',
        on: main,
        phone: { paddingLeft: 20 },
        tablet: { paddingLeft: 32 },
        desktop: { paddingLeft: 24 },
      },
      {
        name: 'ridgeline',
        on: (page) => page.locator('.ridge'),
        phone: { height: 170 },
        tablet: { height: 200 },
        desktop: { height: 250 },
        low: { height: 100 },
      },
    ],
  },
  {
    thing: 'code page with an error',
    parts: [
      { name: 'page', on: (page) => page.locator('body'), all: { fill: 'page-public' } },
      {
        name: 'panel',
        on: (page) => around(title(page)),
        all: { fill: 'surface', border: [1, 'border-panel'], radius: 18 },
        phone: { width: 350, paddingLeft: 20 },
        tablet: { width: 440, paddingLeft: 32 },
        desktop: { width: 440, paddingLeft: 32 },
      },
      {
        name: 'heading',
        on: title,
        all: { font: 'Display', weight: 700, color: 'ink' },
        phone: { size: 28, lineHeight: 1.15, tracking: -0.02 },
        tablet: { size: 34 },
        desktop: { size: 34 },
      },
      {
        name: 'text',
        on: (page) => page.getByText(/^Enter the code to see/),
        all: { font: 'Text', size: 16, color: 'text-body' },
      },
      { name: 'label', on: (page) => words(page, 'Preview code'), all: { size: 15, weight: 600, color: 'ink' } },
      {
        name: 'error',
        on: (page) => words(page, 'Enter the code.'),
        all: { font: 'Text', size: 15, color: 'error' },
      },
      {
        name: 'field',
        on: (page) => page.locator('#code'),
        all: { font: 'Text', size: 16, height: 48, radius: 10 },
      },
      {
        name: 'button',
        on: (page) => page.getByRole('button', { name: 'Open the website' }),
        all: { fill: 'primary', color: 'surface', height: 48, radius: 10 },
      },
    ],
  },
  {
    thing: 'offline page',
    parts: [
      { name: 'page', on: (page) => page.locator('body'), all: { fill: 'navy', paddingLeft: 20 } },
      {
        name: 'heading',
        on: title,
        all: { font: 'device', weight: 700, color: 'surface', lineHeight: 1.1 },
        phone: { size: 32 },
        tablet: { size: 46 },
        desktop: { size: 46 },
      },
      {
        name: 'text',
        on: (page) => page.getByText(/^We are updating our website/),
        all: { color: 'on-navy' },
        phone: { size: 17 },
        tablet: { size: 19 },
        desktop: { size: 19 },
      },
    ],
  },
];

const sizes = screens.filter(({ width }) => [390, 834, 1440].includes(width));
const rangeOf = (width: number): Range => (width < 768 ? 'phone' : width < 1280 ? 'tablet' : 'desktop');

// The fonts of the headings and of the text are drawn from the files that were loaded, not only named. Chromium
// can say which font drew the letters of an element. The other browsers can say which files are loaded.
async function fontsLoaded(page: Page, families: string[]) {
  await fontsThere(page);
  const loaded = await page.evaluate(() =>
    [...document.fonts].filter((font) => font.status === 'loaded').map((font) => font.family.replaceAll('"', '')),
  );
  for (const family of families) expect(loaded, family).toContain(family);
}

async function drawnWith(page: Page, part: Locator) {
  const session = await page.context().newCDPSession(page);
  await session.send('DOM.enable');
  await session.send('CSS.enable');
  await part.evaluate((element) => element.setAttribute('data-drawn', ''));
  const { root } = await session.send('DOM.getDocument', { depth: -1 });
  const { nodeId } = await session.send('DOM.querySelector', { nodeId: root.nodeId, selector: '[data-drawn]' });
  const { fonts } = await session.send('CSS.getPlatformFontsForNode', { nodeId });
  await part.evaluate((element) => element.removeAttribute('data-drawn'));
  await session.detach();
  return fonts.map(({ familyName, isCustomFont }) => `${familyName}${isCustomFont ? ', from a file' : ''}`);
}

for (const [at, { thing: name, only, parts }] of design.entries()) {
  const thing = everything.find((entry) => entry.name === name)!;
  const what = `${name}${only ? `, ${only.join(' and ')}` : ''} (${at + 1}): colors, sizes and spaces of the contract`;
  const inRange = ({ width }: { width: number }) => !only || only.includes(rangeOf(width));

  test(what, async ({ page, watch }) => {
    const here = layoutsHere(test.info(), sizes).filter(inRange);
    // No phone shows the desktop layout, so a phone project measures it at the desktop size.
    const shown = here.length > 0 ? here : sizes.filter(inRange);
    await atEach(page, watch, thing, shown, async ({ width, height }) => {
      const range = rangeOf(width);
      const used = new Set<string>();
      for (const part of parts) {
        const look = { ...part.all, ...part[range], ...(height < 500 ? part.low : {}) };
        const expected = wanted(look);
        await expect.soft(part.on(page), `${part.name} at ${width}`).toBeVisible();
        expect.soft(await seen(part.on(page), expected), `${part.name} at ${width}`).toEqual(expected);
        if (look.font && look.font !== 'device') used.add(`Red Hat ${look.font} Variable`);
      }
      await fontsLoaded(page, [...used]);
    });
  });
}

for (const [name, heading, text] of [
  ['/news', 'News', 'This page is not ready yet.'],
  ['/admin', 'Dashboard', 'This page is not ready yet.'],
  ['Coming soon', 'Our Lady of Mt. Carmel Parish', 'Our new website is coming soon.'],
  ['code page', 'Preview the new website', 'Enter the code to see the website before it opens.'],
] as const) {
  test(`${name}: the heading and the text are drawn with the parish's two fonts`, async ({
    page,
    watch,
    browserName,
  }) => {
    await everything.find((entry) => entry.name === name)!.open(page, watch);
    await expect(page.getByRole('heading', { level: 1, name: heading, exact: true })).toBeVisible();
    await fontsLoaded(page, ['Red Hat Display Variable', 'Red Hat Text Variable']);
    if (browserName !== 'chromium') return;
    expect(await drawnWith(page, page.getByRole('heading', { level: 1 }))).toEqual([
      expect.stringMatching(/^Red Hat Display.*, from a file$/),
    ]);
    expect(await drawnWith(page, page.getByText(text, { exact: true }))).toEqual([
      expect.stringMatching(/^Red Hat Text.*, from a file$/),
    ]);
  });
}

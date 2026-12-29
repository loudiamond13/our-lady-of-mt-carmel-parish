import '../../index.css';

import { RouterProvider } from 'react-router/dom';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { cdp, page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { forgetVisit } from '@/hooks/useArrival';

import html from '../../../index.html?raw';
import { createAppRouter } from './router';

// Every page file waits until the test hands it over.
const files = vi.hoisted(() => {
  const waiting: (() => void)[] = [];
  return {
    held:
      <T,>(load: () => Promise<T>) =>
      () =>
        new Promise<void>((done) => waiting.push(done)).then(load),
    arrive: () => {
      for (const done of waiting.splice(0)) done();
    },
  };
});

vi.mock('./pageFiles', async (original) => {
  const real = await original<typeof import('./pageFiles')>();
  return {
    ...real,
    homeFile: files.held(real.homeFile),
    notReadyFile: files.held(real.notReadyFile),
    notFoundFile: files.held(real.notFoundFile),
    adminLayoutFile: files.held(real.adminLayoutFile),
    dashboardFile: files.held(real.dashboardFile),
    adminNotReadyFile: files.held(real.adminNotReadyFile),
  };
});

const parish = 'Our Lady of Mt. Carmel Parish';
const sentence = 'This page could not load. Check your connection and try again.';

beforeEach(() => {
  forgetVisit();
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
});

afterEach(() => {
  vi.useRealTimers();
});

// Two frames: React and the router end what they started. Vitest's own polling moves a faked clock, so the
// checks between the steps of the clock read the page at once.
const settle = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));

const after = async (ms: number) => {
  await settle();
  await vi.advanceTimersByTimeAsync(ms);
  await settle();
};

const seen = (element: Element) => element.checkVisibility({ visibilityProperty: true });

function focus(element: Element) {
  if (!(element instanceof HTMLElement)) throw new Error('This part cannot take the focus.');
  element.focus();
}

// Every time "Loading." was put on the page.
let heard: number;
let listening: MutationObserver;
beforeEach(() => {
  heard = 0;
  listening = new MutationObserver((changes) => {
    for (const change of changes) {
      const added = change.type === 'characterData' ? [change.target] : [...change.addedNodes];
      heard += added.filter((node) => node.textContent === 'Loading.').length;
    }
  });
  listening.observe(document.body, { childList: true, characterData: true, subtree: true });
});
afterEach(() => listening.disconnect());

async function open(address: string, width = 390) {
  await page.viewport(width, 844);
  window.history.replaceState(null, '', address);
  const screen = await render(<RouterProvider router={createAppRouter()} />);
  await settle();
  const main = () => screen.getByRole('main').element();
  const shapes = () => [...main().querySelectorAll('.animate-skeleton')];
  const words = () => [...main().querySelectorAll('h1, p')].map((line) => line.textContent);
  const heading = (name: string) => screen.getByRole('main').getByRole('heading', { level: 1, name, exact: true });
  const arrive = async (name: string) => {
    files.arrive();
    await expect.element(heading(name)).toBeVisible();
  };
  return { screen, main, shapes, words, heading, arrive };
}

test('a public page first shows the real header and footer, with its shapes between them', async () => {
  const app = await open('/news');

  expect(seen(app.screen.getByRole('banner').element())).toBe(true);
  expect(seen(app.screen.getByRole('contentinfo').element())).toBe(true);
  expect(seen(app.screen.getByRole('navigation', { name: 'Sections' }).element())).toBe(true);
  expect(app.main().getAttribute('aria-busy')).toBe('true');
  expect(app.words()).toEqual(['News', 'This page is not ready yet.']);
  expect(app.screen.getByRole('main').getByRole('heading').query()).toBeNull();
  await app.arrive('News');
});

test('the shapes wait 200 ms in their room, then show, and "Loading." is said once', async () => {
  const app = await open('/news');
  const footer = () => app.screen.getByRole('contentinfo').element().getBoundingClientRect().top;
  const before = footer();

  await after(199);
  expect(app.shapes()).toHaveLength(2);
  expect(app.shapes().filter(seen)).toEqual([]);
  expect(heard).toBe(0);
  await after(1);

  expect(app.shapes().every(seen)).toBe(true);
  expect(footer()).toBe(before);
  expect(heard).toBe(1);
  await after(5000);
  await app.arrive('News');
  expect(heard).toBe(1);
  expect(app.main().querySelectorAll('.animate-skeleton')).toHaveLength(0);
  expect(app.main().hasAttribute('aria-busy')).toBe(false);
  // The first page takes no focus.
  expect(document.activeElement).toBe(document.body);
});

test('a page that comes at once says nothing', async () => {
  const app = await open('/news');

  await app.arrive('News');
  await after(500);

  expect(heard).toBe(0);
});

test('the home page first shows the shapes of the welcome area', async () => {
  const app = await open('/', 1440);

  expect(app.words()).toContain(parish);
  expect(app.shapes().length).toBeGreaterThan(5);
  await app.arrive(parish);
});

test('an admin address first shows the shapes of the admin menu, with no public header', async () => {
  const app = await open('/admin/mass-schedule', 1440);

  expect(app.screen.getByRole('contentinfo').query()).toBeNull();
  expect(app.screen.container.textContent).toBe('');
  expect(app.screen.container.querySelectorAll('li > .animate-skeleton')).toHaveLength(9);
  await after(200);
  expect(heard).toBe(1);
  await app.arrive('Mass Schedule');
  await expect.element(app.screen.getByRole('navigation', { name: 'Admin' })).toBeInTheDocument();
});

test('an admin address in any letters gets the admin shapes', async () => {
  const app = await open('/Admin/', 1440);

  expect(app.screen.container.querySelectorAll('li > .animate-skeleton')).toHaveLength(9);
  await app.arrive('Dashboard');
});

test('a link chosen during the first load shows the shapes of its page, and only that page opens', async () => {
  const app = await open('/news', 1440);
  await after(200);

  await app.screen.getByRole('banner').getByRole('link', { name: 'About' }).click();
  await settle();

  expect(app.words()).toEqual(['About', 'This page is not ready yet.']);
  await app.arrive('About');
  expect(app.heading('News').query()).toBeNull();
  expect(heard).toBe(1);
});

// The frame of the page is drawn anew when the first page arrives. The focus of a keyboard user stays.
test.for([
  { width: 390, part: 'the home link', role: 'link', name: 'Our Lady of Mt. Carmel' },
  { width: 390, part: 'the button "More"', role: 'button', name: 'More' },
  { width: 1440, part: 'a link of the footer', role: 'link', name: 'Privacy' },
  { width: 1440, part: 'the skip link', role: 'link', name: 'Skip to main content' },
  { width: 390, part: 'the page area', role: 'main', name: '' },
] as const)('focus on $part stays when the first page arrives', async ({ width, role, name }) => {
  const app = await open('/news', width);
  const part = () => app.screen.getByRole(role, name ? { name, exact: true } : {}).element();
  const first = part();
  focus(first);

  await app.arrive('News');
  await settle();

  // Booleans, so that a failure prints no page.
  expect(part() === first, 'the frame was drawn anew').toBe(false);
  expect(document.activeElement === part(), `${part().tagName} has the focus`).toBe(true);
});

test('a link chosen with the keyboard during the first load gives the heading of its page the focus', async () => {
  const app = await open('/news', 1440);
  focus(app.screen.getByRole('banner').getByRole('link', { name: 'About' }).element());

  await userEvent.keyboard('{Enter}');
  await settle();
  await app.arrive('About');

  await expect.element(app.heading('About')).toHaveFocus();
});

// The message that index.html holds until the app takes its place (D-296).
const startPage = () => new DOMParser().parseFromString(html, 'text/html');

function showStart() {
  const root = document.createElement('div');
  root.append(...startPage().getElementById('root')!.cloneNode(true).childNodes);
  document.body.append(root);
  const message = root.firstElementChild!;
  return { root, message };
}

const lessMotion = (value: 'reduce' | '') =>
  cdp().send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value }] });

test('index.html holds the parish name and the sentence, and no script or style of its own', () => {
  const root = startPage().getElementById('root')!;
  const message = root.firstElementChild!;

  expect(root.children).toHaveLength(1);
  expect(message.className.split(' ')).toContain('start-message');
  expect([...message.children].map((child) => [child.tagName, child.textContent.trim()])).toEqual([
    ['H1', parish],
    ['P', sentence],
  ]);
  expect(root.querySelectorAll('a, button, script, style, [style]')).toHaveLength(0);
  expect(startPage().querySelectorAll('style, [style]')).toHaveLength(0);
  expect([...startPage().scripts].map((script) => script.textContent)).toEqual(['']);
});

test.for(['', 'reduce'] as const)(
  'the message is hidden for 15 seconds, also from screen readers (motion "%s")',
  async (motion, { onTestFinished }) => {
    onTestFinished(async () => {
      await lessMotion('');
    });
    await lessMotion(motion);
    const { root, message } = showStart();
    onTestFinished(() => root.remove());

    // A hidden element is not in the accessibility tree.
    expect(getComputedStyle(message).visibility).toBe('hidden');
    const [animation, ...others] = message.getAnimations();
    expect(others).toEqual([]);
    expect(animation!.effect!.getTiming()).toMatchObject({ delay: 15_000, duration: 0, fill: 'forwards' });
    const effect = animation!.effect;
    const changed = effect instanceof KeyframeEffect ? effect.getKeyframes().map((frame) => Object.keys(frame)) : [];
    expect(changed.flat()).not.toContain('transform');
    animation!.pause();
    animation!.currentTime = 14_999;
    expect(getComputedStyle(message).visibility).toBe('hidden');
    animation!.currentTime = 15_000;
    expect(getComputedStyle(message).visibility).toBe('visible');
  },
);

test('the message goes when the app takes its place', async () => {
  const { root, message } = showStart();
  root.id = 'root';
  window.history.replaceState(null, '', '/news');

  // A new query gives a new copy of main.tsx, so its code runs again.
  const copy: string = '../../main.tsx?first-load';
  await import(/* @vite-ignore */ copy);
  await expect.poll(() => message.isConnected).toBe(false);

  expect(root.textContent).not.toContain(sentence);
  files.arrive();
  root.remove();
});

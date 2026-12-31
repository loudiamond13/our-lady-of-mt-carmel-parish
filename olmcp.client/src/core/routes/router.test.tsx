import '../../index.css';

import axe from 'axe-core';
import { isValidElement } from 'react';
import { RouterProvider } from 'react-router/dom';
import { beforeEach, expect, test, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { forgetVisit } from '@/hooks/useArrival';
import RootLayout from '@/layouts/RootLayout';

import { AdminLoadError } from './AdminLoadError';
import LoadError from './LoadError';
import { MessageAlone } from './MessageAlone';
import { notFoundTitle, pageList } from './pageList';
import { createAppRouter } from './router';

// A page file is noted the first time anything asks for it.
const asked = vi.hoisted((): string[] => []);

vi.mock('@/modules/public/pages/HomePage', (original) => {
  asked.push('home');
  return original();
});
vi.mock('@/modules/public/pages/NotReadyPage', (original) => {
  asked.push('not ready');
  return original();
});
vi.mock('@/modules/public/pages/NotFoundPage', (original) => {
  asked.push('not found');
  return original();
});
vi.mock('@/layouts/AdminLayout', (original) => {
  asked.push('admin layout');
  return original();
});
vi.mock('@/modules/admin/pages/DashboardPage', (original) => {
  asked.push('dashboard');
  return original();
});
vi.mock('@/modules/admin/pages/AdminNotReadyPage', (original) => {
  asked.push('admin not ready');
  return original();
});
vi.mock('@/modules/admin/pages/AdminNotFoundPage', (original) => {
  asked.push('admin not found');
  return original();
});

const parish = 'Our Lady of Mt. Carmel Parish';
// The home link of the header, at the phone width these tests run at.
const homeLinkName = 'Our Lady of Mt. Carmel';
const notFound = 'We could not find that page.';

// "Pages and titles" of the UI contract.
const notReady = [
  ['/mass-times', 'Mass Times'],
  ['/news', 'News'],
  ['/bulletin-board', 'Bulletin Board'],
  ['/sacraments', 'Sacraments'],
  ['/about', 'About'],
  ['/contact', 'Contact'],
  ['/give', 'Give'],
  ['/plan-a-visit', 'Plan a Visit'],
  ['/mass-intentions', 'Mass Intentions'],
  ['/privacy', 'Privacy'],
  ['/staff-sign-in', 'Staff sign in'],
  ['/sign-out', 'Sign out'],
] as const;

const adminPages = [
  ['/admin', 'Dashboard'],
  ['/admin/parish-information', 'Parish Information'],
  ['/admin/pages-and-links', 'Pages and Links'],
  ['/admin/mass-schedule', 'Mass Schedule'],
  ['/admin/news-and-bulletin-board', 'News and Bulletin Board'],
  ['/admin/weekly-bulletins', 'Weekly Bulletins (PDF)'],
  ['/admin/users-and-roles', 'Users and Roles'],
] as const;

beforeEach(() => {
  forgetVisit();
  document.title = 'Before the first page';
});

async function openAt(address: string) {
  window.history.replaceState(null, '', address);
  const screen = await render(<RouterProvider router={createAppRouter()} />);
  const heading = (name: string) => screen.getByRole('main').getByRole('heading', { level: 1, name, exact: true });
  return {
    screen,
    heading,
    toNews: () => screen.getByRole('main').getByRole('link', { name: 'News' }).click(),
    toHome: () => screen.getByRole('banner').getByRole('link', { name: homeLinkName }).click(),
  };
}

// First in this file: a page file stays loaded once a test has opened it.
test('a page file is not asked for before its page opens', async () => {
  const app = await openAt('/no-such-page');
  await expect.element(app.heading(notFound)).toBeVisible();
  expect(asked).toEqual(['not found']);

  // Pointing at a link asks for its page's file early, and the click then asks for nothing more.
  await app.screen.getByRole('main').getByRole('link', { name: 'News' }).hover();
  await expect.poll(() => asked).toEqual(['not found', 'not ready']);
  await expect.element(app.heading(notFound)).toBeVisible();
  await app.toNews();
  await expect.element(app.heading('News')).toBeVisible();
  expect(asked).toEqual(['not found', 'not ready']);

  await app.screen.getByRole('banner').getByRole('link', { name: homeLinkName }).hover();
  await expect.poll(() => asked).toEqual(['not found', 'not ready', 'home']);
  await expect.element(app.heading('News')).toBeVisible();
  await app.toHome();
  await expect.element(app.heading(parish)).toBeVisible();
  expect(asked).toEqual(['not found', 'not ready', 'home']);
});

// NET-04: this stays the second test, before any other one opens an admin address.
test('the admin files are asked for only when an admin address opens', async () => {
  const before = [...asked];
  expect(before).not.toContain('admin layout');

  const app = await openAt('/admin');
  await expect.element(app.heading('Dashboard')).toBeVisible();

  expect(asked.slice(before.length).toSorted()).toEqual(['admin layout', 'dashboard']);
});

for (const [address, name] of notReady) {
  test(`${address} opens with its heading and tab title, and is not ready`, async () => {
    const app = await openAt(address);

    await expect.element(app.heading(name)).toBeVisible();
    await expect.element(app.screen.getByRole('main').getByText('This page is not ready yet.')).toBeVisible();
    await expect.poll(() => document.title).toBe(`${name} | ${parish}`);
  });
}

// D-248: the mark of a page and what the page shows never differ. The admin ones are with the admin tests.
for (const { address, heading, ready } of pageList) {
  test(`${address} says that it is not ready exactly when its mark says so`, async () => {
    const app = await openAt(address);
    await expect.element(app.heading(heading)).toBeVisible();

    const note = app.screen.getByRole('main').getByText('This page is not ready yet.');

    await expect.poll(() => note.query() !== null).toBe(!ready);
  });
}

test('the home page has the parish name as heading and tab title', async () => {
  const app = await openAt('/');

  await expect.element(app.heading(parish)).toBeVisible();
  await expect.poll(() => document.title).toBe(parish);
});

test('a slash at the end gives the same page', async () => {
  const app = await openAt('/news/');

  await expect.element(app.heading('News')).toBeVisible();
  await expect.poll(() => document.title).toBe(`News | ${parish}`);
});

test('an unknown address shows the not found page, and never the typed address', async () => {
  const app = await openAt('/typed-by-somebody?word=other-typed-word');

  await expect.element(app.heading(notFound)).toBeVisible();
  await expect.poll(() => document.title).toBe(`Page not found | ${parish}`);
  expect(document.body.textContent).not.toMatch(/typed-by-somebody|other-typed-word/);
  expect(document.title).not.toContain('typed');
});

test('after a link the new page has its tab title, and focus on its heading', async () => {
  const app = await openAt('/no-such-page');
  await expect.element(app.heading(notFound)).toBeVisible();

  await app.toNews();
  await expect.element(app.heading('News')).toHaveFocus();
  expect(document.title).toBe(`News | ${parish}`);

  await app.toHome();
  await expect.element(app.heading(parish)).toHaveFocus();
  expect(document.title).toBe(parish);
});

// Two pages of the same kind: the heading must be a new one, or a screen reader hears nothing.
test('Back between two pages that are not ready focuses the other heading', async () => {
  const app = await openAt('/about');
  await expect.element(app.heading('About')).toBeVisible();
  // No page links to another of its kind yet, so the entry is made as the router makes one.
  window.history.pushState({ key: 'to-contact', idx: 1 }, '', '/contact');
  window.dispatchEvent(new PopStateEvent('popstate'));
  await expect.element(app.heading('Contact')).toHaveFocus();
  const contact = app.heading('Contact').element();

  window.history.back();

  await expect.element(app.heading('About')).toHaveFocus();
  expect(contact.isConnected).toBe(false);
});

test('going between pages keeps the same header', async () => {
  const app = await openAt('/no-such-page');
  await expect.element(app.heading(notFound)).toBeVisible();
  const header = app.screen.getByRole('banner').element();

  await app.toNews();
  await expect.element(app.heading('News')).toBeVisible();
  expect(app.screen.getByRole('banner').element()).toBe(header);

  await app.toHome();
  await expect.element(app.heading(parish)).toBeVisible();
  expect(app.screen.getByRole('banner').element()).toBe(header);
});

test('/admin opens the dashboard inside the admin layout', async () => {
  await page.viewport(834, 1000);
  const app = await openAt('/admin');

  await expect.element(app.heading('Dashboard')).toBeVisible();
  await expect.element(app.screen.getByRole('main').getByText('This page is not ready yet.')).toBeVisible();
  await expect.element(app.screen.getByRole('navigation', { name: 'Admin' })).toBeInTheDocument();
  await expect.element(app.screen.getByRole('contentinfo')).not.toBeInTheDocument();
  await expect.poll(() => document.title).toBe('Dashboard | OLMC Admin');
  // The size the other tests of this file run at.
  await page.viewport(414, 896);
});

// The size of a tablet, where the admin menu stands open.
async function openAdminAt(address: string) {
  await page.viewport(834, 1000);
  const app = await openAt(address);
  const menu = app.screen.getByRole('navigation', { name: 'Admin' });
  // The names of the items that are marked as the current page.
  const current = () =>
    [...menu.element().querySelectorAll('[aria-current="page"]')].map((link) => link.getAttribute('aria-label'));
  return { ...app, menu, current };
}

for (const [address, name] of adminPages) {
  test(`${address} opens in the admin layout with its heading and tab title, and is not ready`, async () => {
    const app = await openAdminAt(address);

    await expect.element(app.heading(name)).toBeVisible();
    await expect.element(app.screen.getByRole('main').getByText('This page is not ready yet.')).toBeVisible();
    await expect.poll(() => document.title).toBe(`${name} | OLMC Admin`);
    expect(app.current()).toEqual([name === 'Dashboard' ? 'Home, Dashboard' : name]);
    await expect.element(app.screen.getByRole('contentinfo')).not.toBeInTheDocument();
    await page.viewport(414, 896);
  });
}

test('an unknown admin address keeps the admin menu, marks no item and never shows the typed address', async () => {
  const app = await openAdminAt('/admin/typed-by-somebody?word=other-typed-word');

  await expect.element(app.heading(notFound)).toBeVisible();
  await expect.element(app.menu).toBeVisible();
  await expect.poll(() => document.title).toBe('Page not found | OLMC Admin');
  expect(app.current()).toEqual([]);
  await expect.element(app.screen.getByRole('contentinfo')).not.toBeInTheDocument();
  expect(document.body.textContent).not.toMatch(/typed-by-somebody|other-typed-word/);

  await app.screen.getByRole('main').getByRole('link', { name: 'Go to the dashboard' }).click();

  await expect.element(app.heading('Dashboard')).toHaveFocus();
  await expect.poll(() => document.title).toBe('Dashboard | OLMC Admin');
  await page.viewport(414, 896);
});

test('a menu item opens its page, with focus on the heading', async () => {
  const app = await openAdminAt('/admin');
  await expect.element(app.heading('Dashboard')).toBeVisible();

  await app.menu.getByRole('link', { name: 'Mass Schedule' }).click();
  await expect.element(app.heading('Mass Schedule')).toHaveFocus();
  expect(document.title).toBe('Mass Schedule | OLMC Admin');

  await app.menu.getByRole('link', { name: 'Users and Roles' }).click();
  await expect.element(app.heading('Users and Roles')).toHaveFocus();
  expect(document.title).toBe('Users and Roles | OLMC Admin');
  await page.viewport(414, 896);
});

for (const [address, name] of [...adminPages, ['/admin/no-such-page', notFound]] as const) {
  test(`axe finds nothing at ${address}`, async () => {
    const app = await openAt(address);
    await expect.element(app.heading(name)).toBeVisible();

    const { violations } = await axe.run(document.body);

    expect(violations.map((violation) => violation.id)).toEqual([]);
  });
}

for (const [address, name] of [['/', parish], ...notReady, ['/no-such-page', notFound]] as const) {
  test(`axe finds nothing at ${address}`, async () => {
    const app = await openAt(address);
    await expect.element(app.heading(name)).toBeVisible();

    const { violations } = await axe.run(document.body);

    expect(violations.map((violation) => violation.id)).toEqual([]);
  });
}

// D-295: the scroll handling of the root layout then counts for every page.
test('every page of the router sits under the one root route, which has no address', () => {
  const router = createAppRouter();
  const addresses = (routes: typeof router.routes): string[] =>
    routes.flatMap((route) => [...(route.path ? [route.path] : []), ...addresses(route.children ?? [])]);

  expect(router.routes).toHaveLength(1);
  const [root] = router.routes;
  expect(root?.path).toBeUndefined();
  // The router keeps a route's component as an element.
  expect(isValidElement(root?.element) && root.element.type).toBe(RootLayout);
  expect(addresses(router.routes)).toEqual([
    '/',
    ...notReady.map(([address]) => address),
    '*',
    ...adminPages.map(([address]) => address),
    '/admin/*',
  ]);
  router.dispose();
});

// D-266: the error part is on the page itself, so the layout around it stays.
test('each page route has the load error, and each layout has a message that stands alone', () => {
  const router = createAppRouter();
  const all = (routes: typeof router.routes): typeof router.routes =>
    routes.flatMap((route) => [route, ...all(route.children ?? [])]);
  // The title of the load error of a route, or nothing when the route has none.
  const loadError = ({ errorElement }: (typeof router.routes)[number]) => {
    if (!isValidElement<{ title?: string; children?: unknown }>(errorElement)) return undefined;
    if (errorElement.type === MessageAlone) return 'alone';
    // Without a layout around it, the message stands in a main area of its own.
    const part = errorElement.type === AdminLoadError ? errorElement.props.children : errorElement;
    return isValidElement<{ title?: string }>(part) && part.type === LoadError
      ? (part.props.title ?? 'the title of the tab')
      : undefined;
  };
  const pages = all(router.routes).filter((route) => route.path);
  const others = all(router.routes).filter((route) => !route.path);

  expect(pages.map((route) => [route.path, loadError(route)])).toEqual([
    ...pageList.map((entry) => [entry.address, entry.title]),
    ['*', notFoundTitle],
    // An admin title stays in the admin files. The admin layout gives the tab its title.
    ...[...adminPages.map(([address]) => address), '/admin/*'].map((address) => [address, 'the title of the tab']),
  ]);
  // The root, the public layout and the admin layout. The root has its message together with the line that reads out.
  expect(others.map(loadError)).toEqual([undefined, 'alone', 'the title of the tab']);
  expect(isValidElement(others[0]?.errorElement)).toBe(true);
  router.dispose();
});

// A page is loaded on demand, so the kept place may only be used once the page is there.
test('a page that is opened again by a reload stands where the reader left it', async () => {
  await page.viewport(320, 200);
  // What the router leaves behind when the browser leaves a page.
  sessionStorage.setItem('react-router-scroll-positions', JSON.stringify({ 'before-reload': 100 }));
  window.history.replaceState({ key: 'before-reload', idx: 0, usr: null }, '', '/no-such-page');

  const screen = await render(<RouterProvider router={createAppRouter()} />);

  await expect.element(screen.getByRole('heading', { level: 1, name: notFound })).toBeVisible();
  await expect.poll(() => window.scrollY).toBe(100);
  sessionStorage.clear();
});

// The first entry of every visit has no key, and the router would file them all under one place.
test('a new visit does not stand at the kept place of an earlier one', async () => {
  await page.viewport(320, 200);
  // What an earlier visit in the same tab leaves behind.
  sessionStorage.setItem('react-router-scroll-positions', JSON.stringify({ default: 100 }));
  window.history.replaceState(null, '', '/no-such-page');

  const screen = await render(<RouterProvider router={createAppRouter()} />);

  await expect.element(screen.getByRole('heading', { level: 1, name: notFound })).toBeVisible();
  // The kept place is used after the page shows.
  await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  expect(window.scrollY).toBe(0);
  sessionStorage.clear();
});

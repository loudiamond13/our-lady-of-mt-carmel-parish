// The admin layout on the published app, and no admin file on any public page (NET-04).
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { AxeBuilder } from '@axe-core/playwright';
import type { Locator, Page } from '@playwright/test';
import { build } from 'vite';

import { paintedFrame, places, skipToMain, wholeFrame } from './support/mainFrame';
import { arrived, openPage, pages } from './support/pages';
import { screens, sidewaysScroll } from './support/screens';
import { expect, test } from './support/watch';

type Chunk = { file: string; imports?: string[]; css?: string[]; assets?: string[] };

// As tools/gates/size-budgets.mjs: admin code is the admin folder and the admin layout.
const isAdmin = (source: string) => source.startsWith('src/modules/admin/') || source === 'src/layouts/AdminLayout.tsx';

let adminFiles: string[] = [];
// Those of them that /admin itself needs. Each other admin page has a file of its own.
let dashboardFiles: string[] = [];
let publicPageFiles: string[] = [];

// The list of built files says which file comes from which source. The shipped build has no such list, so the
// report build writes one here, with the same file names.
test.beforeAll(async () => {
  const folder = mkdtempSync(join(tmpdir(), 'olmcp-built-files-'));
  try {
    await build({
      root: join(import.meta.dirname, '..'),
      mode: 'report',
      logLevel: 'silent',
      build: { outDir: folder, emptyOutDir: true },
    });
    const list: Record<string, Chunk> = JSON.parse(readFileSync(join(folder, '.vite', 'manifest.json'), 'utf8'));
    // The files of these entries and of all they import at once.
    const filesOf = (entries: string[]) => {
      const sources = new Set(entries);
      // A set also visits what is added while it is walked.
      for (const source of sources) for (const next of list[source]!.imports ?? []) sources.add(next);
      return [...sources].flatMap((source) => {
        const { file, css = [], assets = [] } = list[source]!;
        return [file, ...css, ...assets].map((name) => `/${name}`);
      });
    };
    const admin = Object.keys(list).filter(isAdmin);
    const others = Object.keys(list).filter(
      (source) => source === 'index.html' || source.startsWith('src/modules/public/'),
    );
    const open = new Set(filesOf(others));
    adminFiles = filesOf(admin).filter((file) => !open.has(file));
    const dashboard = ['src/layouts/AdminLayout.tsx', 'src/modules/admin/pages/DashboardPage.tsx'];
    dashboardFiles = filesOf(dashboard).filter((file) => !open.has(file));
    publicPageFiles = others.filter((source) => source !== 'index.html').map((source) => `/${list[source]!.file}`);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});

function requested(page: Page): Set<string> {
  const paths = new Set<string>();
  page.on('request', (request) => paths.add(new URL(request.url()).pathname));
  return paths;
}

const sizes = [
  { width: 390, height: 844 },
  { width: 834, height: 1194 },
  { width: 1440, height: 900 },
];
const heading = (page: Page, name: string) =>
  page.getByRole('main').getByRole('heading', { level: 1, name, exact: true });
const menuButton = (page: Page) => page.getByRole('banner').getByRole('button', { name: 'Menu' });

async function openAdmin(page: Page) {
  const response = await page.goto('/admin');
  expect(response?.status()).toBe(200);
  await expect(heading(page, 'Dashboard')).toBeVisible();
  await expect(page).toHaveTitle('Dashboard | OLMC Admin');
}

// One walk for each size, so that each stays well inside the time limit of a test.
for (const size of sizes) {
  test(`at ${size.width} px no public page asks for an admin file, with pointer and focus on every link`, async ({
    page,
  }) => {
    expect(adminFiles.length).toBeGreaterThanOrEqual(2);
    const paths = requested(page);
    await page.setViewportSize(size);

    for (const shown of pages) {
      await openPage(page, shown);
      await expect(heading(page, shown.heading)).toBeVisible();
      // The links of a closed menu come into reach.
      if (size.width < 1280) await menuButton(page).click();
      const links = await page.locator('a[href^="/"]:visible').all();
      expect(links.length, shown.address).toBeGreaterThan(3);
      for (const link of links) {
        expect(await link.getAttribute('href'), shown.address).not.toMatch(/^\/admin/);
        await link.hover();
        await link.focus();
      }
    }

    // Pointing at a link did load page files early, so a load of an admin file would have shown.
    expect(publicPageFiles.filter((file) => paths.has(file))).toEqual(publicPageFiles);
    expect(adminFiles.filter((file) => paths.has(file))).toEqual([]);

    // And the test does see an admin file when one is loaded.
    await openAdmin(page);
    expect(dashboardFiles.length).toBeGreaterThanOrEqual(2);
    expect(adminFiles.filter((file) => paths.has(file)).toSorted()).toEqual(dashboardFiles.toSorted());
  });
}

test('/admin fits every screen size, also with the menu open and with text at 200%', async ({ page }) => {
  await openAdmin(page);

  for (const text of ['100%', '200%']) {
    await page.evaluate((size) => {
      document.documentElement.style.fontSize = size;
    }, text);
    for (const size of screens) {
      await page.setViewportSize(size);
      const where = `${size.width} by ${size.height} at ${text}`;
      expect(await sidewaysScroll(page), where).toEqual([]);
      if (size.width >= 768) continue;
      await menuButton(page).click();
      await expect(page.getByRole('navigation', { name: 'Admin' })).toBeVisible();
      await arrived(page);
      expect(await sidewaysScroll(page), `${where}, menu open`).toEqual([]);
      await menuButton(page).click();
      await arrived(page);
    }
  }
});

test('the admin portal shows its layout at each size, and axe finds nothing', async ({ page }) => {
  for (const size of sizes) {
    await page.setViewportSize(size);
    await openAdmin(page);
    await expect(page.getByRole('main').getByText('This page is not ready yet.')).toBeVisible();
    await expect(page.getByRole('contentinfo')).toHaveCount(0);
    if (size.width < 768) await menuButton(page).click();
    await expect(page.getByRole('navigation', { name: 'Admin' }).getByRole('link')).toHaveCount(
      size.width < 768 ? 9 : 7,
    );

    const { violations } = await new AxeBuilder({ page }).analyze();

    expect(
      violations.map((violation) => violation.id),
      `${size.width} px`,
    ).toEqual([]);
  }
});

// What each size calls the two links of the bottom group.
const ways = [
  { size: sizes[0]!, view: 'View public site', menu: true },
  { size: sizes[1]!, view: 'View site, public', menu: false },
  { size: sizes[2]!, view: 'View public site', menu: false },
];

for (const { size, view, menu } of ways) {
  test(`at ${size.width} px "View public site" and "Sign out" open their pages in the same tab`, async ({
    page,
    context,
  }) => {
    await page.setViewportSize(size);
    const targets = [
      { name: view, address: '/', title: 'Our Lady of Mt. Carmel Parish' },
      { name: 'Sign out', address: '/sign-out', title: 'Sign out' },
    ];

    for (const { name, address, title } of targets) {
      await openAdmin(page);
      if (menu) await menuButton(page).click();

      await page.getByRole('banner').getByRole('link', { name, exact: true }).click();

      await expect(heading(page, title)).toBeFocused();
      expect(new URL(page.url()).pathname).toBe(address);
      await expect(page.getByRole('contentinfo')).toBeVisible();
    }
    expect(context.pages()).toHaveLength(1);
  });
}

// AdminPhoneHeader.test.tsx proves D-326, the menu that closes between two pages of the portal.
test('coming back to the admin portal with Back finds its menu closed', async ({ page }) => {
  await page.setViewportSize(sizes[0]!);
  await openAdmin(page);
  await menuButton(page).click();
  await page.getByRole('banner').getByRole('link', { name: 'View public site' }).click();
  await expect(heading(page, 'Our Lady of Mt. Carmel Parish')).toBeFocused();

  await page.goBack();
  await expect(heading(page, 'Dashboard')).toBeFocused();
  await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'false');
  await menuButton(page).click();
  await page.goForward();
  await expect(heading(page, 'Our Lady of Mt. Carmel Parish')).toBeFocused();
  await page.goBack();

  await expect(heading(page, 'Dashboard')).toBeFocused();
  await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'false');
});

const fill = (part: Locator) => part.evaluate((element) => getComputedStyle(element).backgroundColor);

for (const size of sizes.slice(1)) {
  test(`at ${size.width} px a menu item that is held down has the fill of the current one`, async ({ page }) => {
    await page.setViewportSize(size);
    await openAdmin(page);
    const menu = page.getByRole('navigation', { name: 'Admin' });
    const item = menu.locator('a[href="/admin/mass-schedule"]');
    const current = await fill(menu.locator('a[aria-current="page"]'));
    await item.hover();
    expect(await fill(item)).not.toBe(current);

    await page.mouse.down();

    expect(await fill(item)).toBe(current);
    await page.mouse.up();
    await expect(heading(page, 'Mass Schedule')).toBeFocused();
  });
}

// D-327, D-334.
for (const size of sizes) {
  test(`at ${size.width} px "Skip to main content" draws one blue line inside the admin page area (D-334)`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    await openAdmin(page);
    expect(await sidewaysScroll(page)).toEqual([]);
    const before = await places(page);

    await skipToMain(page);

    expect(await paintedFrame(page)).toEqual(wholeFrame);
    expect(await places(page)).toEqual(before);
    expect(await sidewaysScroll(page)).toEqual([]);
  });
}

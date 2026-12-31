import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { env } from 'node:process';

import { AxeBuilder } from '@axe-core/playwright';
import type { Locator, Page } from '@playwright/test';

import { lockedOrigin } from '../playwright.config';
import { fontsThere, screens, sidewaysScroll } from './support/screens';
import { expect, test } from './support/watch';

// WRONG CODES. The app counts them for everyone together, and after 20 every new try waits (D-281). All
// browsers of a run, and the browser tests of later plans, share these 20. The tests run one after another.
// - A run sends one wrong code for each browser, and never 20 or more in all, repeats of a failed test too.
// - A test that only needs a page with an error sends an empty code, which does not count.
// - The answer "too many tries" is proven by the server tests, not here.
// THE RIGHT CODE is typed one key at a time and never put into an assertion, so no report can hold it.
// A spec that types it switches traces off. support/codeSearch.ts searches every run for it.

test.use({ baseURL: lockedOrigin, trace: 'off' });
// No picture of the page's text in the notes of a failed test either.
env.PLAYWRIGHT_NO_COPY_PROMPT = '1';

const parish = 'Our Lady of Mt. Carmel Parish';
const soon = 'Our new website is coming soon.';
const title = 'Preview the new website';
const notRight = 'That code is not right. Check it and try again.';
const enterTheCode = 'Enter the code.';

const field = (page: Page) => page.getByLabel('Preview code');
const showCode = (page: Page) => page.getByRole('checkbox', { name: 'Show code' });
const openButton = (page: Page) => page.getByRole('button', { name: 'Open the website' });
const heading = (page: Page) => page.getByRole('heading', { level: 1, name: title });

// In small letters with dashes, as a person may type it. One key at a time: a report then shows single
// letters and never the code.
async function typeCode(page: Page) {
  const code = env.Preview__Code;
  if (!code) throw new Error('The run made no preview code.');
  for (const key of code.toLowerCase().replaceAll(/(.{5})(?=.)/g, '$1-')) await page.keyboard.press(key);
}

// The real site, not "Coming soon". Without scripts its body is still empty.
async function expectTheSite(page: Page) {
  await expect(page).toHaveURL('/');
  await expect(page).toHaveTitle(parish);
  await expect(page.locator('#root')).toHaveCount(1);
  await expect(page.getByText(soon)).toHaveCount(0);
}

// On a narrow screen the ridgeline drawing is wider than its box, which cuts it: the contract shows the
// middle of the drawing there. So the box is measured and the drawing inside it is not.
async function expectNoSidewaysScroll(page: Page, at: string) {
  await expect(page.locator('.ridge')).toHaveCSS('overflow-x', 'hidden');
  await page.locator('.ridge img').evaluate((drawing) => {
    drawing.style.visibility = 'hidden';
  });
  expect(await sidewaysScroll(page), at).toEqual([]);
}

async function expectComingSoonEverywhere(page: Page) {
  for (const { width, height } of screens) {
    await page.setViewportSize({ width, height });
    for (const address of ['/', '/news', '/admin']) {
      await page.goto(address);

      await expect(page.getByRole('heading', { level: 1, name: parish })).toBeVisible();
      await expect(page.getByText(soon)).toBeVisible();
      await expectNoSidewaysScroll(page, `${address} at ${width} by ${height}`);
    }
  }
}

test('Coming soon shows at every address and every size', async ({ page }) => {
  await expectComingSoonEverywhere(page);
});

test('the two lines of the parish name on Coming soon are about the same length (D-361)', async ({ page }) => {
  for (const width of [834, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await fontsThere(page);

    const lines = await page.getByRole('heading', { level: 1 }).evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      return [...range.getClientRects()].map((line) => line.width);
    });

    expect(lines).toHaveLength(2);
    expect(Math.min(...lines) / Math.max(...lines)).toBeGreaterThan(0.6);
  }
});

test('the hills of Coming soon keep their height when the text grows', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText(soon)).toBeVisible();

  for (const [width, height, hills] of [
    [390, 844, 170],
    [834, 1194, 200],
    [1440, 900, 250],
    [844, 390, 100],
  ] as const) {
    await page.setViewportSize({ width, height });
    for (const size of ['100%', '200%']) {
      await page.evaluate((text) => (document.documentElement.style.fontSize = text), size);
      const at = `${width} by ${height}, text at ${size}`;
      await expect(page.locator('.ridge'), at).toHaveCSS('height', `${hills}px`);
    }
  }
});

async function expectNoAxeFinding(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((violation) => violation.id)).toEqual([]);
}

test('in high contrast the logo of Coming soon takes the color of the text (D-398)', async ({ page, browserName }) => {
  const colors = () =>
    page.locator('.mark > *').evaluateAll((parts) => ({
      lines: parts.map((part) => getComputedStyle(part).stroke),
      text: getComputedStyle(document.body).color,
    }));
  const [white, gold] = ['rgb(255, 255, 255)', 'rgb(255, 200, 87)'];
  const usual = [white, white, gold, gold];
  await page.goto('/');
  expect((await colors()).lines).toEqual(usual);

  await page.emulateMedia({ forcedColors: 'active', colorScheme: 'light' });

  const { lines, text } = await colors();
  // Safari has no forced colors and keeps its own.
  expect(lines).toEqual(browserName === 'webkit' ? usual : Array(4).fill(text));
  expect(text === white).toBe(browserName === 'webkit');
});

test('axe finds nothing on Coming soon and on the code page', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText(soon)).toBeVisible();
  await expectNoAxeFinding(page);

  await page.goto('/preview');
  await expect(showCode(page)).toBeVisible();
  await expectNoAxeFinding(page);
});

test('axe finds nothing on the code page with an error', async ({ page, watch }) => {
  watch.expectBadStatus('/preview', 400);
  await page.goto('/preview');
  await openButton(page).click();
  await expect(page.getByText(enterTheCode)).toBeVisible();
  await expect(showCode(page)).toBeVisible();

  await expectNoAxeFinding(page);
});

test('the owner types the code once, is on the site, and no address holds the code', async ({ page, watch }) => {
  watch.expectBadStatus('/preview', 400);
  const addresses: string[] = [];
  page.on('request', (request) => addresses.push(request.url()));
  page.on('framenavigated', (frame) => addresses.push(frame.url()));

  await page.goto('/preview');
  await expect(heading(page)).toBeVisible();
  await expect(page).toHaveTitle(title);
  await field(page).click();
  await page.keyboard.type('not-the-code');
  await page.keyboard.press('Enter');

  await expect(page.getByText(notRight)).toBeVisible();
  await expect(page).toHaveTitle(`Error: ${title}`);
  await expect(field(page)).toBeFocused();
  await expect(field(page)).toHaveValue('');
  await expect(field(page)).toHaveAttribute('aria-invalid', 'true');
  await expect(field(page)).toHaveAccessibleDescription(notRight);
  // Leaving too early cuts the fonts off.
  await sidewaysScroll(page);

  await typeCode(page);
  await openButton(page).click();

  await expectTheSite(page);
  await expect(page.getByRole('banner')).toBeVisible();
  await sidewaysScroll(page);
  await page.goto('/news');
  await expect(page.getByRole('heading', { level: 1, name: 'News' })).toBeVisible();
  await sidewaysScroll(page);
  // Open now, so the code page is not shown again.
  await page.goto('/preview');
  await expectTheSite(page);
  await sidewaysScroll(page);

  const code = env.Preview__Code ?? '';
  // Booleans, so a failure never shows an address.
  expect(addresses.length).toBeGreaterThan(3);
  expect(addresses.some((address) => address.toUpperCase().replaceAll('-', '').includes(code))).toBe(false);
  expect(addresses.every((address) => new URL(address).search === '')).toBe(true);
});

test('the code page works with the keyboard alone', async ({ page }) => {
  await page.goto('/preview');
  await expect(showCode(page)).toBeVisible();
  // Focus starts at the top of the page, not in the field.
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);

  await page.keyboard.press('Tab');
  await expect(field(page)).toBeFocused();
  await page.keyboard.type('abc');
  await page.keyboard.press('Tab');
  await expect(showCode(page)).toBeFocused();
  await page.keyboard.press('Space');
  await expect(field(page)).toHaveAttribute('type', 'text');
  await page.keyboard.press('Space');
  await expect(field(page)).toHaveAttribute('type', 'password');
  await page.keyboard.press('Tab');
  await expect(openButton(page)).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Shift+Tab');
  await expect(field(page)).toBeFocused();
  for (let time = 0; time < 3; time++) await page.keyboard.press('Backspace');
  await sidewaysScroll(page);

  await typeCode(page);
  await page.keyboard.press('Enter');

  await expectTheSite(page);
  await sidewaysScroll(page);
});

test.describe('with scripts off', () => {
  test.use({ javaScriptEnabled: false });

  test('Coming soon shows at every address and every size', async ({ page }) => {
    await expectComingSoonEverywhere(page);
  });

  test('the code page works, with no "Show code"', async ({ page, watch }) => {
    watch.expectBadStatus('/preview', 400);
    await page.goto('/preview');
    await expect(heading(page)).toBeVisible();
    await expect(showCode(page)).toHaveCount(0);
    await page.keyboard.press('Tab');
    await expect(field(page)).toBeFocused();
    await sidewaysScroll(page);
    await page.keyboard.press('Enter');

    await expect(page.getByText(enterTheCode)).toBeVisible();
    await expect(page).toHaveTitle(`Error: ${title}`);
    // Without any script.
    await expect(field(page)).toBeFocused();
    await sidewaysScroll(page);
    await typeCode(page);
    await page.keyboard.press('Enter');

    await expectTheSite(page);
  });
});

// The values of the computed style, by name.
const styles = (target: Locator, names: string[]) =>
  target.evaluate((element, wanted) => {
    const style = getComputedStyle(element);
    return Object.fromEntries(wanted.map((name) => [name, style.getPropertyValue(name)]));
  }, names);

const box = async (target: Locator) => {
  const found = await target.boundingBox();
  if (!found) throw new Error('not on the page');
  return found;
};

const navy = 'rgb(11, 27, 69)';
const ink = 'rgb(11, 23, 54)';
const primary = 'rgb(36, 70, 224)';
const primarySmall = 'rgb(31, 61, 196)';
const white = 'rgb(255, 255, 255)';
const borderPanel = 'rgb(220, 227, 240)';
const borderInput = 'rgb(120, 134, 166)';
const error = 'rgb(179, 38, 30)';

// "Code page" of the UI contract. The panel is 440 px, and on a phone the screen less 20 px at each side.
const layouts = [
  { width: 390, height: 844, panel: 350, padding: '20px', title: '28px', ring: '2px' },
  { width: 1440, height: 900, panel: 440, padding: '32px', title: '34px', ring: '3px' },
];

for (const layout of layouts) {
  test(`the code page has the sizes and colors of the contract at ${layout.width} px`, async ({ page }) => {
    await page.setViewportSize(layout);
    await page.goto('/preview');
    await expect(showCode(page)).toBeVisible();
    await page.mouse.move(0, 0);
    const panel = page.locator('.panel');

    const frame = await box(panel);
    expect(frame.width).toBe(layout.panel);
    // In the middle of the page, both ways.
    expect(Math.abs(layout.width - frame.width - 2 * frame.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(layout.height - frame.height - 2 * frame.y)).toBeLessThanOrEqual(1);
    expect(
      await styles(panel, [
        'padding-left',
        'border-top-width',
        'border-top-color',
        'border-radius',
        'background-color',
      ]),
    ).toEqual({
      'padding-left': layout.padding,
      'border-top-width': '1px',
      'border-top-color': borderPanel,
      'border-radius': '18px',
      'background-color': white,
    });
    expect(await styles(heading(page), ['font-size', 'font-weight', 'color'])).toEqual({
      'font-size': layout.title,
      'font-weight': '700',
      color: ink,
    });
    expect(await styles(page.locator('label[for="code"]'), ['font-size', 'font-weight'])).toEqual({
      'font-size': '15px',
      'font-weight': '600',
    });
    expect(await styles(field(page), ['font-size', 'border-top-width', 'border-top-color', 'border-radius'])).toEqual({
      'font-size': '16px',
      'border-top-width': '1px',
      'border-top-color': borderInput,
      'border-radius': '10px',
    });
    const input = await box(field(page));
    const button = await box(openButton(page));
    expect(input.height).toBeGreaterThanOrEqual(48);
    expect(button.height).toBeGreaterThanOrEqual(48);
    // As wide as the panel is inside.
    expect([button.x, button.width]).toEqual([input.x, input.width]);
    expect((await box(page.locator('label.show'))).height).toBeGreaterThanOrEqual(44);
    expect(await styles(openButton(page), ['background-color', 'color'])).toEqual({
      'background-color': primary,
      color: white,
    });
    await openButton(page).hover();
    expect(await styles(openButton(page), ['background-color'])).toEqual({ 'background-color': primarySmall });
    await page.mouse.down();
    expect(await styles(openButton(page), ['background-color'])).toEqual({ 'background-color': navy });
    // Let go away from the button, so nothing is sent.
    await page.mouse.move(0, 0);
    await page.mouse.up();
    await field(page).focus();
    await page.keyboard.press('Shift');
    expect(await styles(field(page), ['outline-style', 'outline-width', 'outline-color', 'outline-offset'])).toEqual({
      'outline-style': 'solid',
      'outline-width': '3px',
      'outline-color': primary,
      'outline-offset': layout.ring,
    });
  });
}

test('the error stands above the field in the error color', async ({ page, watch }) => {
  watch.expectBadStatus('/preview', 400);
  await page.goto('/preview');
  await openButton(page).click();
  const sentence = page.getByText(enterTheCode);

  await expect(sentence).toBeVisible();
  await expect(showCode(page)).toBeVisible();
  expect(await styles(sentence, ['font-size', 'color'])).toEqual({ 'font-size': '15px', color: error });
  expect(await styles(field(page), ['border-top-color'])).toEqual({ 'border-top-color': error });
  const label = await box(page.locator('label[for="code"]'));
  const message = await box(sentence);
  expect(message.y).toBeGreaterThanOrEqual(label.y + label.height);
  expect((await box(field(page))).y).toBeGreaterThanOrEqual(message.y + message.height);
  // Sideways scroll at every size, with the longer page.
  for (const { width, height } of screens) {
    await page.setViewportSize({ width, height });
    expect(await sidewaysScroll(page), `${width} by ${height}`).toEqual([]);
  }
});

// D-297: no script of ours answers for the server.
test("a connection that drops while the code is sent shows the browser's own page", async ({
  browser,
  browserName,
}) => {
  // A context of its own: the shared watch fails on every dropped request.
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto('/preview');
  await expect(showCode(page)).toBeVisible();
  await sidewaysScroll(page);
  await page.route('**/preview', (route) => route.abort('connectionfailed'));
  const dropped = page.waitForEvent('requestfailed');

  await openButton(page).click();

  expect((await dropped).method()).toBe('POST');
  // Only Chromium has an error page of its own here. The others are checked for the lost request alone.
  if (browserName === 'chromium') {
    await expect.poll(() => page.url()).toBe('chrome-error://chromewebdata/');
    await expect(openButton(page)).toHaveCount(0);
  }
  await context.close();
});

const sha256 = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');

// The server holds its own copy, as the client build renames its font files.
for (const name of ['red-hat-display', 'red-hat-text']) {
  test(`the lock serves the ${name} font file of the approved package`, async ({ request }) => {
    const client = join(test.info().project.testDir, '..');
    const approved = sha256(
      readFileSync(join(client, `node_modules/@fontsource-variable/${name}/files/${name}-latin-wght-normal.woff2`)),
    );
    const held = sha256(readFileSync(join(client, `../OLMCP.Server/Shared/Preview/Files/${name}.woff2`)));
    const served = await request.get(`/preview-files/${name}.woff2`);

    expect([held, sha256(await served.body())]).toEqual([approved, approved]);
  });
}

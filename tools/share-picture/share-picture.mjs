// Draws the picture of the share card (D-247, D-289) into the folder the app serves.
// Usage: node tools/share-picture/share-picture.mjs
// Started by hand, not in CI. Needs the client packages and Playwright's Chromium.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tokens } from '../gates/theme-tokens.mjs';

const client = new URL('../../olmcp.client/', import.meta.url);
const { chromium } = createRequire(new URL('package.json', client))('playwright');
const font = readFileSync(
  new URL('node_modules/@fontsource-variable/red-hat-display/files/red-hat-display-latin-wght-normal.woff2', client),
);

const lines = ['Our Lady of', 'Mt. Carmel Parish'];

// A page of its own: it asks no server for anything.
const html = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<style>
@font-face { font-family: Card; font-weight: 300 900; src: url(data:font/woff2;base64,${font.toString('base64')}); }
body {
  display: grid; place-content: center; margin: 0; width: 1200px; height: 630px;
  background: ${tokens['--color-navy']}; color: ${tokens['--color-surface']};
  font: 700 84px/1.02 Card; letter-spacing: -0.035em; text-align: center; white-space: nowrap;
}
</style>
<body>${lines.join('<br>')}</body>
</html>`;

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.setContent(html);
  // It fails here rather than draw with another font.
  const loaded = await page.evaluate(async () => (await document.fonts.load('700 84px Card')).length);
  if (loaded !== 1) throw new Error('the font did not load');
  writeFileSync(new URL('public/share-card.png', client), await page.screenshot({ type: 'png' }));
} finally {
  await browser.close();
}

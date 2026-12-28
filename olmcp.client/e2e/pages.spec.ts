import { expect, test } from './support/watch';

// A plain request runs no script, so this is what the server sends by itself.
test('the server sends the title and description of the news page', async ({ request }) => {
  const answer = await request.get('/news');
  const html = await answer.text();

  expect(answer.status()).toBe(200);
  expect(html.match(/<title>[^<]*<\/title>/g)).toEqual(['<title>News | Our Lady of Mt. Carmel Parish</title>']);
  expect(html.match(/<meta\s+name="description"[^>]*>/g)).toEqual([
    '<meta name="description" content="News at Our Lady of Mt. Carmel Parish." />',
  ]);
});

test('the news page shows in the public layout', async ({ page }) => {
  await page.goto('/news');

  await expect(page.getByRole('main').getByRole('heading', { level: 1, name: 'News' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  await expect(page.getByRole('main').getByText('This page is not ready yet.')).toBeVisible();
  await expect(page.getByRole('banner').getByRole('link', { name: 'Our Lady of Mt. Carmel Parish' })).toBeVisible();
});

// D-295, on the published app: the content policy is in force here, and a blocked script fails the test.
test('a link starts at the top, and Back and a reload return to the old place', async ({ page, watch }) => {
  watch.expectBadStatus('/no-such-page', 404);
  // Low enough that both pages scroll.
  await page.setViewportSize({ width: 320, height: 120 });
  await page.goto('/no-such-page');
  const heading = (name: string) => page.getByRole('heading', { level: 1, name });
  const place = () => page.evaluate(() => window.scrollY);
  const news = page.getByRole('link', { name: 'News' });
  await news.scrollIntoViewIfNeeded();
  const left = await place();
  expect(left).toBeGreaterThan(0);
  await expect(heading('We could not find that page.')).not.toBeFocused();

  await news.click();

  await expect(heading('News')).toBeFocused();
  await expect(page).toHaveTitle('News | Our Lady of Mt. Carmel Parish');
  expect(await place()).toBe(0);

  await page.goBack();

  await expect(heading('We could not find that page.')).toBeFocused();
  await expect.poll(place).toBe(left);

  await page.goForward();
  await expect(heading('News')).toBeFocused();
  await page.evaluate(() => window.scrollTo(0, 30));
  expect(await place()).toBe(30);

  await page.reload();

  await expect(heading('News')).toBeVisible();
  await expect.poll(place).toBe(30);
});

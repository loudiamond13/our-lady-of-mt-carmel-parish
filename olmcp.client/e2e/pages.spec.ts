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

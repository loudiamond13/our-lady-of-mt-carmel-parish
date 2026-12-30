import { notFoundTitle, pageList } from '../src/core/routes/pageList';
import { expect, test } from './support/watch';

// What the server sends by itself: no script runs.
test.use({ javaScriptEnabled: false });

// The server has a list of its own. Every entry of the app's list must agree with it.
for (const { address, title, description, ready } of pageList) {
  test(`the server sends the head of ${address}`, async ({ page }) => {
    const answer = await page.goto(address);

    expect(answer?.status()).toBe(200);
    await expect(page).toHaveTitle(title);
    const meta = page.locator('meta[name="description"]');
    await expect(meta).toHaveCount(1);
    await expect(meta).toHaveAttribute('content', description);
    // A page that is not built is kept out of search results, and the app marks the same ones.
    const robots = page.locator('meta[name="robots"]');
    await expect(robots).toHaveCount(ready ? 0 : 1);
    if (!ready) await expect(robots).toHaveAttribute('content', 'noindex');
  });
}

test('the server titles an unknown address as the app does', async ({ page, watch }) => {
  watch.expectBadStatus('/no-such-page', 404);

  const answer = await page.goto('/no-such-page');

  expect(answer?.status()).toBe(404);
  await expect(page).toHaveTitle(notFoundTitle);
});

test('HEAD answers like GET, without a body', async ({ request }) => {
  const get = await request.get('/news/');

  const head = await request.head('/news/');

  expect(head.status()).toBe(get.status());
  expect(head.headers()['content-type']).toBe(get.headers()['content-type']);
  expect((await head.body()).length).toBe(0);
});

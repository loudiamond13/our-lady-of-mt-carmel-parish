// Everything that can be seen, at every size of the design contract.
import { sidewaysScroll } from './support/screens';
import { expect, test } from './support/watch';

// A change of size reaches the app with the next frame of the browser. Without a wait for it, the shared measure
// sees the old layout on the new screen.
test('a measure right after a change of size sees the layout of the new size', async ({ page }) => {
  await page.goto('/admin/users-and-roles');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '200%';
  });
  const sidebar = page.getByRole('banner');

  for (let round = 0; round < 40; round++) {
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect.poll(async () => (await sidebar.boundingBox())?.width).toBe(560);
    await page.setViewportSize({ width: 320, height: 640 });
    expect(await sidewaysScroll(page), `round ${round}`).toEqual([]);
  }
});

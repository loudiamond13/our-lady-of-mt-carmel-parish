import { expect, test } from 'vitest';
import { render } from 'vitest-browser-react';

import NewsPage from './NewsPage';

test('the news page has its title as the level 1 heading and says it is not ready', async () => {
  const screen = await render(<NewsPage />);

  await expect.element(screen.getByRole('heading', { level: 1 })).toHaveTextContent('News');
  await expect.element(screen.getByText('This page is not ready yet.')).toBeVisible();
});

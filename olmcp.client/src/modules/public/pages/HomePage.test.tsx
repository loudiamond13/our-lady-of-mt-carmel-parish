import { expect, test } from 'vitest';
import { render } from 'vitest-browser-react';

import HomePage from './HomePage';

test('the home page has the parish name as its level 1 heading', async () => {
  const screen = await render(<HomePage />);

  await expect.element(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Our Lady of Mt. Carmel Parish');
});

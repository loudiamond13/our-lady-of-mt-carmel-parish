import { expect, test } from 'vitest';

import { adminFiles, homeFile, notFoundFile, notReadyFile, pageFileAt } from './pageFiles';
import { homePage, innerPages } from './pageList';

// The routes load the same three, so an early load asks for what the click will need.
test('each address of the app has the file of its page', () => {
  expect(pageFileAt(homePage.address)).toBe(homeFile);
  expect(innerPages.map((page) => pageFileAt(page.address))).toEqual(innerPages.map(() => notReadyFile));
  expect(pageFileAt('/no-such-page')).toBe(notFoundFile);
  expect(pageFileAt('/admin')).toBe(adminFiles);
  // Not built yet: these show the not found page.
  expect(pageFileAt('/admin/mass-schedule')).toBe(notFoundFile);
});

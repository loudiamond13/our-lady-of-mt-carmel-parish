import { expect, test } from 'vitest';

import {
  adminFiles,
  adminNotFoundFiles,
  adminNotReadyAddresses,
  adminNotReadyFiles,
  homeFile,
  notFoundFile,
  notReadyFile,
  pageFileAt,
} from './pageFiles';
import { homePage, innerPages } from './pageList';

// The routes load the same files, so an early load asks for what the click will need.
test('each address of the app has the file of its page', () => {
  expect(pageFileAt(homePage.address)).toBe(homeFile);
  // A page that is built has a file of its own (D-248).
  const files = innerPages.map((page) => pageFileAt(page.address));
  expect(files.map((file) => file === notReadyFile)).toEqual(innerPages.map((page) => !page.ready));
  expect(files).not.toContain(notFoundFile);
  expect(pageFileAt('/no-such-page')).toBe(notFoundFile);
  expect(pageFileAt('/admin')).toBe(adminFiles);
  expect(adminNotReadyAddresses.map(pageFileAt)).toEqual(adminNotReadyAddresses.map(() => adminNotReadyFiles));
  expect(pageFileAt('/admin/no-such-page')).toBe(adminNotFoundFiles);
});

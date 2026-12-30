import type { Locator, Page } from '@playwright/test';

import type { Box } from './contrast';
import { expectPicture } from './watch';

/** A picture of a part of the screen, one pixel for each CSS pixel. */
export function pictureOf(page: Page, clip: Box) {
  expectPicture(page);
  return page.screenshot({ clip, scale: 'css' });
}

/** A picture of one element, one pixel for each CSS pixel. */
export function pictureOfPart(part: Locator) {
  expectPicture(part.page());
  return part.screenshot({ scale: 'css' });
}

import { homePage, innerPages } from './pageList';

// The file of each page. The routes and the early load of a link use the same ones, so each is loaded once.
export const homeFile = () => import('@/modules/public/pages/HomePage');
export const notReadyFile = () => import('@/modules/public/pages/NotReadyPage');
export const notFoundFile = () => import('@/modules/public/pages/NotFoundPage');

/** The file of the page at an address of the app. */
export function pageFileAt(address: string): () => Promise<unknown> {
  if (address === homePage.address) return homeFile;
  return innerPages.some((page) => page.address === address) ? notReadyFile : notFoundFile;
}

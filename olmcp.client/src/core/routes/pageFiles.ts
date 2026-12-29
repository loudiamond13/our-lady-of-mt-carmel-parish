import { homePage, innerPages } from './pageList';

// The file of each page. The routes and the early load of a link use the same ones, so each is loaded once.
export const homeFile = () => import('@/modules/public/pages/HomePage');
export const notReadyFile = () => import('@/modules/public/pages/NotReadyPage');
export const notFoundFile = () => import('@/modules/public/pages/NotFoundPage');
// The admin portal is loaded on demand, layout and all, so that no public file holds admin code (NET-04).
export const adminLayoutFile = () => import('@/layouts/AdminLayout');
export const dashboardFile = () => import('@/modules/admin/pages/DashboardPage');
export const adminFiles = () => Promise.all([adminLayoutFile(), dashboardFile()]);

/** The file of the page at an address of the app. */
export function pageFileAt(address: string): () => Promise<unknown> {
  if (address === homePage.address) return homeFile;
  if (address === '/admin') return adminFiles;
  return innerPages.some((page) => page.address === address) ? notReadyFile : notFoundFile;
}

import { homePage, innerPages } from './pageList';

// The admin addresses of the pages that are not built. Their headings and titles stay in the admin files (NET-04).
export const adminNotReadyAddresses = [
  '/admin/parish-information',
  '/admin/pages-and-links',
  '/admin/mass-schedule',
  '/admin/news-and-bulletin-board',
  '/admin/weekly-bulletins',
  '/admin/users-and-roles',
] as const;
export type AdminAddress = '/admin' | (typeof adminNotReadyAddresses)[number];
/** True for an address of the admin portal, known or not. */
export const isAdminAddress = (address: string): boolean => address === '/admin' || address.startsWith('/admin/');

// The file of each page. The routes and the early load of a link use the same ones, so each is loaded once.
export const homeFile = () => import('@/modules/public/pages/HomePage');
export const notReadyFile = () => import('@/modules/public/pages/NotReadyPage');
export const notFoundFile = () => import('@/modules/public/pages/NotFoundPage');
// The admin portal is loaded on demand, layout and all, so that no public file holds admin code (NET-04).
export const adminLayoutFile = () => import('@/layouts/AdminLayout');
export const dashboardFile = () => import('@/modules/admin/pages/DashboardPage');
export const adminNotReadyFile = () => import('@/modules/admin/pages/AdminNotReadyPage');
export const adminNotFoundFile = () => import('@/modules/admin/pages/AdminNotFoundPage');
// An admin page needs the layout around it too.
export const adminFiles = () => Promise.all([adminLayoutFile(), dashboardFile()]);
export const adminNotReadyFiles = () => Promise.all([adminLayoutFile(), adminNotReadyFile()]);
export const adminNotFoundFiles = () => Promise.all([adminLayoutFile(), adminNotFoundFile()]);

/** The file of the page at an address of the app. */
export function pageFileAt(address: string): () => Promise<unknown> {
  if (address === homePage.address) return homeFile;
  if (address === '/admin') return adminFiles;
  if (adminNotReadyAddresses.some((known) => known === address)) return adminNotReadyFiles;
  if (isAdminAddress(address)) return adminNotFoundFiles;
  return innerPages.some((page) => page.address === address) ? notReadyFile : notFoundFile;
}

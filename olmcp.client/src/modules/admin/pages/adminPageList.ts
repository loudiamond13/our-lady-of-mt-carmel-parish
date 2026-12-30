// Address, heading and tab title of every admin page (UI contract, "Pages and titles"). Only admin files import it,
// so that no public file holds an admin title (NET-04). The server has a list of its own.
import type { AdminAddress } from '@/core/routes/pageFiles';

export type AdminPage = {
  address: AdminAddress;
  heading: string;
  title: string;
  /** True when the page is built. Before launch every page must be (D-248). */
  ready: boolean;
};

const site = 'OLMC Admin';

const page = (address: AdminAddress, heading: string): AdminPage => ({
  address,
  heading,
  title: `${heading} | ${site}`,
  ready: false,
});

// In the order of the menu. The type asks for every admin address.
const byAddress: Record<AdminAddress, AdminPage> = {
  '/admin': page('/admin', 'Dashboard'),
  '/admin/parish-information': page('/admin/parish-information', 'Parish Information'),
  '/admin/pages-and-links': page('/admin/pages-and-links', 'Pages and Links'),
  '/admin/mass-schedule': page('/admin/mass-schedule', 'Mass Schedule'),
  '/admin/news-and-bulletin-board': page('/admin/news-and-bulletin-board', 'News and Bulletin Board'),
  '/admin/weekly-bulletins': page('/admin/weekly-bulletins', 'Weekly Bulletins (PDF)'),
  '/admin/users-and-roles': page('/admin/users-and-roles', 'Users and Roles'),
};

export const adminPageList: readonly AdminPage[] = Object.values(byAddress);

export const adminPage = (address: AdminAddress): AdminPage => byAddress[address];

export const adminNotFoundTitle = `Page not found | ${site}`;

/** The tab title of an admin address, read as the router reads it: any letter case, a slash at the end. */
export function adminTitleAt(pathname: string): string {
  const address = pathname.toLowerCase().replace(/\/$/, '');
  return adminPageList.find((known) => known.address === address)?.title ?? adminNotFoundTitle;
}

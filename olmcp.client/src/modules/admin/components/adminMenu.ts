// The items of the admin menu (UI contract, "Menu items").
import { Clock, ExternalLink, File, House, LayoutGrid, LogOut, Newspaper, PanelsTopLeft, Users } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

import type { AdminAddress } from '@/core/routes/pageFiles';
import { homePage, type PageAddress } from '@/core/routes/pageList';

import { adminPageList } from '../pages/adminPageList';

export type AdminMenuItem = {
  name: string;
  /** What the tablet strip shows. */
  short: string;
  /** What screen readers hear on a tablet, where it is not the name. */
  spoken?: string;
  address: PageAddress;
  icon: LucideIcon;
};

// What a menu item adds to its page. Its name is the page's heading.
const looks: Record<AdminAddress, Pick<AdminMenuItem, 'short' | 'spoken' | 'icon'>> = {
  '/admin': { short: 'Home', spoken: 'Home, Dashboard', icon: LayoutGrid },
  '/admin/parish-information': { short: 'Parish', icon: House },
  '/admin/pages-and-links': { short: 'Pages', icon: PanelsTopLeft },
  '/admin/mass-schedule': { short: 'Mass', icon: Clock },
  '/admin/news-and-bulletin-board': { short: 'News', icon: Newspaper },
  '/admin/weekly-bulletins': { short: 'Bulletins', icon: File },
  '/admin/users-and-roles': { short: 'Users', icon: Users },
};

export const adminMenu: readonly AdminMenuItem[] = adminPageList.map(({ address, heading }) => ({
  name: heading,
  address,
  ...looks[address],
}));

export const adminBottom: readonly AdminMenuItem[] = [
  {
    name: 'View public site',
    short: 'View site',
    spoken: 'View site, public',
    address: homePage.address,
    icon: ExternalLink,
  },
  { name: 'Sign out', short: 'Sign out', address: '/sign-out', icon: LogOut },
];

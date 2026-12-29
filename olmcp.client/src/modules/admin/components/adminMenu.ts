// The items of the admin menu (UI contract, "Menu items").
import { Clock, ExternalLink, File, House, LayoutGrid, LogOut, Newspaper, PanelsTopLeft, Users } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

import { homePage, type PageAddress } from '@/core/routes/pageList';

export type AdminMenuItem = {
  name: string;
  /** What the tablet strip shows. */
  short: string;
  /** What screen readers hear on a tablet, where it is not the name. */
  spoken?: string;
  address: PageAddress;
  icon: LucideIcon;
};

export const adminMenu: readonly AdminMenuItem[] = [
  { name: 'Dashboard', short: 'Home', spoken: 'Home, Dashboard', address: '/admin', icon: LayoutGrid },
  { name: 'Parish Information', short: 'Parish', address: '/admin/parish-information', icon: House },
  { name: 'Pages and Links', short: 'Pages', address: '/admin/pages-and-links', icon: PanelsTopLeft },
  { name: 'Mass Schedule', short: 'Mass', address: '/admin/mass-schedule', icon: Clock },
  { name: 'News and Bulletin Board', short: 'News', address: '/admin/news-and-bulletin-board', icon: Newspaper },
  { name: 'Weekly Bulletins (PDF)', short: 'Bulletins', address: '/admin/weekly-bulletins', icon: File },
  { name: 'Users and Roles', short: 'Users', address: '/admin/users-and-roles', icon: Users },
];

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

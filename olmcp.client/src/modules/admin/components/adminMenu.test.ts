import { Clock, ExternalLink, File, House, LayoutGrid, LogOut, Newspaper, PanelsTopLeft, Users } from 'lucide-react';
import { expect, test } from 'vitest';

import { adminBottom, adminMenu, type AdminMenuItem } from './adminMenu';

const row = ({ name, short, spoken, address }: AdminMenuItem) => [name, short, spoken ?? name, address];

// "Menu items" and "Pages and titles" of the UI contract.
test('the seven items, in order, with what a tablet shows, what it reads out, and their addresses', () => {
  expect(adminMenu.map(row)).toEqual([
    ['Dashboard', 'Home', 'Home, Dashboard', '/admin'],
    ['Parish Information', 'Parish', 'Parish Information', '/admin/parish-information'],
    ['Pages and Links', 'Pages', 'Pages and Links', '/admin/pages-and-links'],
    ['Mass Schedule', 'Mass', 'Mass Schedule', '/admin/mass-schedule'],
    ['News and Bulletin Board', 'News', 'News and Bulletin Board', '/admin/news-and-bulletin-board'],
    ['Weekly Bulletins (PDF)', 'Bulletins', 'Weekly Bulletins (PDF)', '/admin/weekly-bulletins'],
    ['Users and Roles', 'Users', 'Users and Roles', '/admin/users-and-roles'],
  ]);
});

test('the bottom group opens the public site and signs out', () => {
  expect(adminBottom.map(row)).toEqual([
    ['View public site', 'View site', 'View site, public', '/'],
    ['Sign out', 'Sign out', 'Sign out', '/sign-out'],
  ]);
});

test('each item has the lucide icon of the contract', () => {
  expect([...adminMenu, ...adminBottom].map(({ icon }) => icon)).toEqual([
    LayoutGrid,
    House,
    PanelsTopLeft,
    Clock,
    Newspaper,
    File,
    Users,
    ExternalLink,
    LogOut,
  ]);
});

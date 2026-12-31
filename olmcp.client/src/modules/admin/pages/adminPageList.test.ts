import { expect, test } from 'vitest';

import { adminNotReadyAddresses } from '@/core/routes/pageFiles';
import { pageList } from '@/core/routes/pageList';

import { adminMenu } from '../components/adminMenu';
import { adminNotFoundTitle, adminPageList, adminTitleAt } from './adminPageList';

// "Menu items" and "Pages and titles" of the UI contract.
test('the seven admin pages, in the order of the menu, with their headings and tab titles', () => {
  expect(adminPageList.map(({ address, heading, title }) => [address, heading, title])).toEqual([
    ['/admin', 'Dashboard', 'Dashboard | OLMC Admin'],
    ['/admin/parish-information', 'Parish Information', 'Parish Information | OLMC Admin'],
    ['/admin/pages-and-links', 'Pages and Links', 'Pages and Links | OLMC Admin'],
    ['/admin/mass-schedule', 'Mass Schedule', 'Mass Schedule | OLMC Admin'],
    ['/admin/news-and-bulletin-board', 'News and Bulletin Board', 'News and Bulletin Board | OLMC Admin'],
    ['/admin/weekly-bulletins', 'Weekly Bulletins (PDF)', 'Weekly Bulletins (PDF) | OLMC Admin'],
    ['/admin/users-and-roles', 'Users and Roles', 'Users and Roles | OLMC Admin'],
  ]);
});

test('each item of the admin menu takes its name from the page list', () => {
  expect(adminMenu.map(({ address, name }) => [address, name])).toEqual(
    adminPageList.map(({ address, heading }) => [address, heading]),
  );
});

// The routes name the addresses in a public file, without any title.
test('the routes have the same admin addresses', () => {
  expect(adminPageList.map(({ address }) => address)).toEqual(['/admin', ...adminNotReadyAddresses]);
});

// D-248: the launch check lists every page without the mark.
test('no admin page is marked as ready', () => {
  expect(adminPageList.map(({ address, ready }) => [address, ready])).toEqual(
    ['/admin', ...adminNotReadyAddresses].map((address) => [address, false]),
  );
});

test('the two lists of the app hold 20 addresses, none twice', () => {
  const addresses = [...pageList, ...adminPageList].map(({ address }) => address);

  expect(addresses).toHaveLength(20);
  expect(new Set(addresses).size).toBe(20);
});

// The router reads an address in any letter case, also with a slash at the end.
test.for([
  ['/admin', 'Dashboard | OLMC Admin'],
  ['/admin/', 'Dashboard | OLMC Admin'],
  ['/admin/mass-schedule', 'Mass Schedule | OLMC Admin'],
  ['/Admin/Mass-Schedule/', 'Mass Schedule | OLMC Admin'],
  ['/admin/no-such-page', 'Page not found | OLMC Admin'],
  ['/admin/mass-schedule/more', 'Page not found | OLMC Admin'],
])('the tab title at %s is "%s"', ([address, title]) => {
  expect(adminTitleAt(address!)).toBe(title);
  expect(adminNotFoundTitle).toBe('Page not found | OLMC Admin');
});

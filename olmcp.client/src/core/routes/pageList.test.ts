import { expect, test } from 'vitest';

import { notFoundTitle, pageList } from './pageList';

const parish = 'Our Lady of Mt. Carmel Parish';

// Word for word from "Pages and titles" of the UI contract, with D-105, D-145 and D-292.
const contract = [
  [
    '/',
    parish,
    parish,
    'Mass times, parish news, the weekly bulletin and contact details of Our Lady of Mt. Carmel Parish.',
  ],
  [
    '/mass-times',
    'Mass Times',
    'Mass Times | Our Lady of Mt. Carmel Parish',
    'Mass Times at Our Lady of Mt. Carmel Parish.',
  ],
  ['/news', 'News', 'News | Our Lady of Mt. Carmel Parish', 'News at Our Lady of Mt. Carmel Parish.'],
  [
    '/bulletin-board',
    'Bulletin Board',
    'Bulletin Board | Our Lady of Mt. Carmel Parish',
    'Bulletin Board at Our Lady of Mt. Carmel Parish.',
  ],
  [
    '/sacraments',
    'Sacraments',
    'Sacraments | Our Lady of Mt. Carmel Parish',
    'Sacraments at Our Lady of Mt. Carmel Parish.',
  ],
  ['/about', 'About', 'About | Our Lady of Mt. Carmel Parish', 'About at Our Lady of Mt. Carmel Parish.'],
  ['/contact', 'Contact', 'Contact | Our Lady of Mt. Carmel Parish', 'Contact at Our Lady of Mt. Carmel Parish.'],
  ['/give', 'Give', 'Give | Our Lady of Mt. Carmel Parish', 'Give at Our Lady of Mt. Carmel Parish.'],
  [
    '/plan-a-visit',
    'Plan a Visit',
    'Plan a Visit | Our Lady of Mt. Carmel Parish',
    'Plan a Visit at Our Lady of Mt. Carmel Parish.',
  ],
  [
    '/mass-intentions',
    'Mass Intentions',
    'Mass Intentions | Our Lady of Mt. Carmel Parish',
    'Mass Intentions at Our Lady of Mt. Carmel Parish.',
  ],
  ['/privacy', 'Privacy', 'Privacy | Our Lady of Mt. Carmel Parish', 'Privacy at Our Lady of Mt. Carmel Parish.'],
  [
    '/staff-sign-in',
    'Staff sign in',
    'Staff sign in | Our Lady of Mt. Carmel Parish',
    'Staff sign in at Our Lady of Mt. Carmel Parish.',
  ],
  ['/sign-out', 'Sign out', 'Sign out | Our Lady of Mt. Carmel Parish', 'Sign out at Our Lady of Mt. Carmel Parish.'],
];

test('the list holds the public pages of the contract, word for word', () => {
  expect(pageList.map((page) => [page.address, page.heading, page.title, page.description])).toEqual(contract);
});

// D-248: the launch check lists every page without the mark.
test('only home is marked as ready', () => {
  expect(pageList.map((page) => [page.address, page.ready])).toEqual(
    contract.map(([address]) => [address, address === '/']),
  );
});

test('the title of an unknown address is that of the contract', () => {
  expect(notFoundTitle).toBe('Page not found | Our Lady of Mt. Carmel Parish');
});

// The public files must not carry the admin's words.
test('no admin address or title is in the file', async () => {
  const { default: source } = await import('./pageList.ts?raw');
  const adminWords = [
    '/admin',
    'OLMC Admin',
    'Dashboard',
    'Parish Information',
    'Pages and Links',
    'Mass Schedule',
    'News and Bulletin Board',
    'Weekly Bulletins',
    'Users and Roles',
  ];

  expect(adminWords.filter((words) => source.includes(words))).toEqual([]);
});

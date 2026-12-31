import { expect, test } from 'vitest';

import { innerPages } from '@/core/routes/pageList';

import { footerLinks, giveOnline, mainMenu, massTimes, phoneMenu, type MenuItem } from './publicMenus';

const pairs = (items: readonly MenuItem[]) => items.map((item) => [item.name, item.address]);

test('the main menu holds the six links of the contract, in their order', () => {
  expect(pairs(mainMenu)).toEqual([
    ['Mass Times', '/mass-times'],
    ['News', '/news'],
    ['Bulletin Board', '/bulletin-board'],
    ['Sacraments', '/sacraments'],
    ['About', '/about'],
    ['Contact', '/contact'],
  ]);
});

test('the two links outside the menu button open Mass Times and the Give page', () => {
  expect(pairs([massTimes, giveOnline])).toEqual([
    ['Mass Times', '/mass-times'],
    ['Give Online', '/give'],
  ]);
});

test('the phone menu holds the rest, in the order of the contract', () => {
  expect(pairs(phoneMenu)).toEqual([
    ['Sacraments', '/sacraments'],
    ['About', '/about'],
    ['Contact', '/contact'],
    ['Give Online', '/give'],
  ]);
});

test('the footer links are in the order of D-290', () => {
  expect(pairs(footerLinks)).toEqual([
    ['Mass Intentions', '/mass-intentions'],
    ['Privacy', '/privacy'],
    ['Staff sign in', '/staff-sign-in'],
  ]);
});

test('every item opens a page of the page list', () => {
  const known = innerPages.map((page) => page.address);

  const items = [...mainMenu, massTimes, giveOnline, ...phoneMenu, ...footerLinks];

  expect(items.filter((item) => !known.includes(item.address))).toEqual([]);
});

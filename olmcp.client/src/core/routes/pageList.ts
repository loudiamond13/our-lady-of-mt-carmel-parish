// Addresses, titles and descriptions of the public pages (UI contract, D-292). Plain data, so that Node reads it too.
export type PageEntry = {
  address: string;
  heading: string;
  title: string;
  description: string;
};

const parish = 'Our Lady of Mt. Carmel Parish';

const inner = (address: string, heading: string): PageEntry => ({
  address,
  heading,
  title: `${heading} | ${parish}`,
  description: `${heading} at ${parish}.`,
});

export const homePage: PageEntry = {
  address: '/',
  heading: parish,
  title: parish,
  description: `Mass times, parish news, the weekly bulletin and contact details of ${parish}.`,
};

/** Every page but home. None of them is built yet. */
export const innerPages: readonly PageEntry[] = [
  inner('/mass-times', 'Mass Times'),
  inner('/news', 'News'),
  inner('/bulletin-board', 'Bulletin Board'),
  inner('/sacraments', 'Sacraments'),
  inner('/about', 'About'),
  inner('/contact', 'Contact'),
  inner('/give', 'Give'),
  inner('/plan-a-visit', 'Plan a Visit'),
  inner('/mass-intentions', 'Mass Intentions'),
  inner('/privacy', 'Privacy'),
  inner('/staff-sign-in', 'Staff sign in'),
  inner('/sign-out', 'Sign out'),
];

export const pageList: readonly PageEntry[] = [homePage, ...innerPages];

export const notFoundTitle = `Page not found | ${parish}`;

// Addresses, titles and descriptions of the public pages (UI contract, D-292). Plain data, so that Node reads it too.
type Letter =
  | ('a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g' | 'h' | 'i' | 'j' | 'k' | 'l' | 'm')
  | ('n' | 'o' | 'p' | 'q' | 'r' | 's' | 't' | 'u' | 'v' | 'w' | 'x' | 'y' | 'z');

/** An address inside the app. An outside one does not fit: it names a scheme, or starts with two slashes. */
export type PageAddress = '/' | `/${Letter}${string}`;

export type PageEntry = {
  address: PageAddress;
  heading: string;
  title: string;
  description: string;
  /** True when the page is built. Before launch every page must be (D-248). */
  ready: boolean;
};

const parish = 'Our Lady of Mt. Carmel Parish';

const inner = (address: PageAddress, heading: string): PageEntry => ({
  address,
  heading,
  title: `${heading} | ${parish}`,
  description: `${heading} at ${parish}.`,
  ready: false,
});

export const homePage: PageEntry = {
  address: '/',
  heading: parish,
  title: parish,
  description: `Mass times, parish news, the weekly bulletin and contact details of ${parish}.`,
  ready: true,
};

/** Every page but home. One that is built is marked ready and gets a route of its own. */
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

// The words of the message pages. Their shapes are made of the same ones.
export const notReadyText = 'This page is not ready yet.';
export const notFoundHeading = 'We could not find that page.';
export const notFoundText = 'It may have moved, or the address may be mistyped.';

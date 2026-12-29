// The items of the public menus, and which of them each form holds (UI contract, "Public shell").
import { innerPages, type PageAddress } from '@/core/routes/pageList';

export type MenuItem = { name: string; address: PageAddress };

function item(heading: string, name = heading): MenuItem {
  const page = innerPages.find((entry) => entry.heading === heading);
  if (!page) throw new Error(`No page has the heading ${heading}`);
  return { name, address: page.address };
}

export const massTimes = item('Mass Times');
export const giveOnline = item('Give', 'Give Online');

const sacraments = item('Sacraments');
const about = item('About');
const contact = item('Contact');

/** The main links, on desktop and in the tablet menu. */
export const mainMenu = [massTimes, item('News'), item('Bulletin Board'), sacraments, about, contact];

/** What the bottom menu of a phone does not hold. */
export const phoneMenu = [sacraments, about, contact, giveOnline];

export const footerLinks = [item('Mass Intentions'), item('Privacy'), item('Staff sign in')];

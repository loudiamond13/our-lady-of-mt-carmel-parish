// The items of the public menus, and which of them each form holds (UI contract, "Public shell").
import { homePage, innerPages, type PageAddress } from '@/core/routes/pageList';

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

/** The links of the bottom menu of a phone, with their shorter words. "More" comes after them. */
export const home: MenuItem = { name: 'Home', address: homePage.address };
export const mass = item('Mass Times', 'Mass');
export const news = item('News');
export const bulletin = item('Bulletin Board', 'Bulletin');

/** What the bottom menu of a phone does not hold. */
export const phoneMenu = [sacraments, about, contact, giveOnline];

export const footerLinks = [item('Mass Intentions'), item('Privacy'), item('Staff sign in')];

import { createBrowserRouter, type RouteObject } from 'react-router';

import PublicLayout from '@/layouts/PublicLayout';
import RootLayout from '@/layouts/RootLayout';

import { innerPages, type PageEntry } from './pageList';

// Each page's files load when the page is first opened.
const homePage = async () => ({ Component: (await import('@/modules/public/pages/HomePage')).default });
const notFoundPage = async () => ({ Component: (await import('@/modules/public/pages/NotFoundPage')).default });

// One page file for all of them. Each address has its own component, so its heading is a new one.
const notReadyPage = (page: PageEntry) => async () => {
  const { default: NotReadyPage } = await import('@/modules/public/pages/NotReadyPage');
  return { Component: () => <NotReadyPage page={page} /> };
};

// Shown while the first page loads. Without it the router warns in the console. It belongs to the root
// route: the scroll handling then starts with the page there, and a reload keeps its place.
function FirstLoad() {
  return null;
}

const routes: RouteObject[] = [
  {
    Component: RootLayout,
    HydrateFallback: FirstLoad,
    children: [
      {
        Component: PublicLayout,
        children: [
          { path: '/', lazy: homePage },
          ...innerPages.map((page) => ({ path: page.address, lazy: notReadyPage(page) })),
          { path: '*', lazy: notFoundPage },
        ],
      },
    ],
  },
];

// The router gives every first entry without a key the same one, so a new visit would stand at the kept place
// of an earlier one. A key of its own, as the router's part adds for server pages. A reload keeps it.
function keyFirstEntry() {
  if (!window.history.state?.key) {
    window.history.replaceState({ ...window.history.state, key: Math.random().toString(36).slice(2, 10) }, '');
  }
}

export const createAppRouter = () => {
  keyFirstEntry();
  return createBrowserRouter(routes);
};

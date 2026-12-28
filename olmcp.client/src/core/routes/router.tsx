import { createBrowserRouter, type RouteObject } from 'react-router';

import PublicLayout from '@/layouts/PublicLayout';

import { innerPages, type PageEntry } from './pageList';

// Each page's files load when the page is first opened.
const homePage = async () => ({ Component: (await import('@/modules/public/pages/HomePage')).default });
const notFoundPage = async () => ({ Component: (await import('@/modules/public/pages/NotFoundPage')).default });

// One page file for all of them. Each address has its own component, so its heading is a new one.
const notReadyPage = (page: PageEntry) => async () => {
  const { default: NotReadyPage } = await import('@/modules/public/pages/NotReadyPage');
  return { Component: () => <NotReadyPage page={page} /> };
};

// Shown while the first page loads. Without it the router warns in the console.
function FirstLoad() {
  return null;
}

const routes: RouteObject[] = [
  {
    Component: PublicLayout,
    HydrateFallback: FirstLoad,
    children: [
      { path: '/', lazy: homePage },
      ...innerPages.map((page) => ({ path: page.address, lazy: notReadyPage(page) })),
      { path: '*', lazy: notFoundPage },
    ],
  },
];

export const createAppRouter = () => createBrowserRouter(routes);

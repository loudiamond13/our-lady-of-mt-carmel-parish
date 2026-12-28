import { createBrowserRouter, type RouteObject } from 'react-router';

import PublicLayout from '@/layouts/PublicLayout';

// Each page's files load when the page is first opened.
const homePage = async () => ({ Component: (await import('@/modules/public/pages/HomePage')).default });
const newsPage = async () => ({ Component: (await import('@/modules/public/pages/NewsPage')).default });
const notFoundPage = async () => ({ Component: (await import('@/modules/public/pages/NotFoundPage')).default });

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
      { path: '/news', lazy: newsPage },
      { path: '*', lazy: notFoundPage },
    ],
  },
];

export const createAppRouter = () => createBrowserRouter(routes);

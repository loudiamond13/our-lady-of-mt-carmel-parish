import type { ComponentType } from 'react';
import { createBrowserRouter, type RouteObject } from 'react-router';

import PublicLayout from '@/layouts/PublicLayout';
import RootLayout from '@/layouts/RootLayout';

import { lazyPage } from './lazyPage';
import LoadError from './LoadError';
import { adminLayoutFile, dashboardFile, homeFile, notFoundFile, notReadyFile } from './pageFiles';
import { homePage, innerPages, notFoundTitle, type PageEntry } from './pageList';

// Each page's files load when the page is first opened, or earlier when a link to it is pointed at.
const homeRoute = lazyPage(async () => (await homeFile()).default);
const notFoundRoute = lazyPage(async () => (await notFoundFile()).default);
const adminLayoutRoute = lazyPage(async () => (await adminLayoutFile()).default);
const dashboardRoute = lazyPage(async () => (await dashboardFile()).default);

// One page file for all of them. Each address has its own component, so its heading is a new one.
const notReadyPage = (page: PageEntry) => {
  let Page: ComponentType | undefined;
  return lazyPage(async () => {
    const { default: NotReadyPage } = await notReadyFile();
    // Made once, or going to the open page again would draw it from the start.
    return (Page ??= () => <NotReadyPage page={page} />);
  });
};

// D-266: a page that cannot load says so in its own place, so the layout around it stays.
const pageRoute = (path: string, title: string, page: ReturnType<typeof lazyPage>): RouteObject => ({
  path,
  ...page,
  errorElement: <LoadError title={title} />,
});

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
          pageRoute(homePage.address, homePage.title, homeRoute),
          ...innerPages.map((page) => pageRoute(page.address, page.title, notReadyPage(page))),
          pageRoute('*', notFoundTitle, notFoundRoute),
        ],
      },
      // The admin titles are in the admin files. A load error here leaves the title the server sent.
      {
        ...adminLayoutRoute,
        // Without the layout there is no menu to keep, so the message stands alone.
        errorElement: (
          <main>
            <LoadError />
          </main>
        ),
        children: [{ path: '/admin', ...dashboardRoute, errorElement: <LoadError /> }],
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

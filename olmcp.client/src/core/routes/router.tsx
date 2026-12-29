import type { ComponentType } from 'react';
import { createBrowserRouter, useLocation, useNavigation, type RouteObject } from 'react-router';

import { LoadingLine, plainAddress } from '@/components/PageArea';
import { mainId } from '@/components/SkipLink';
import { hiddenShapes, useWaited } from '@/hooks/useWaited';
import AdminFirstLoad from '@/layouts/AdminFirstLoad';
import PublicLayout, { PublicFrame } from '@/layouts/PublicLayout';
import RootLayout from '@/layouts/RootLayout';
import { publicSkeleton } from '@/modules/public/components/PublicSkeletons';

import { lazyPage } from './lazyPage';
import LoadError from './LoadError';
import {
  adminLayoutFile,
  adminNotFoundFile,
  adminNotReadyAddresses,
  adminNotReadyFile,
  dashboardFile,
  homeFile,
  isAdminAddress,
  notFoundFile,
  notReadyFile,
} from './pageFiles';
import { homePage, innerPages, notFoundTitle } from './pageList';

// Each page's files load when the page is first opened, or earlier when a link to it is pointed at.
const homeRoute = lazyPage(async () => (await homeFile()).default);
const notFoundRoute = lazyPage(async () => (await notFoundFile()).default);
const adminLayoutRoute = lazyPage(async () => (await adminLayoutFile()).default);
const dashboardRoute = lazyPage(async () => (await dashboardFile()).default);
const adminNotFoundRoute = lazyPage(async () => (await adminNotFoundFile()).default);

// One page file for several addresses. Each address has its own component, so its heading is a new one.
function sharedFile<Props extends object>(file: () => Promise<{ default: ComponentType<Props> }>, props: Props) {
  let Page: ComponentType | undefined;
  return lazyPage(async () => {
    const { default: Shared } = await file();
    // Made once, or going to the open page again would draw it from the start.
    return (Page ??= () => <Shared {...props} />);
  });
}

// D-266: a page that cannot load says so in its own place, so the layout around it stays.
const pageRoute = (path: string, title: string, page: ReturnType<typeof lazyPage>): RouteObject => ({
  path,
  ...page,
  errorElement: <LoadError title={title} />,
});

// The admin titles are in the admin files. The admin layout gives its load error the tab title and its look.
const adminRoute = (path: string, page: ReturnType<typeof lazyPage>): RouteObject => ({
  path,
  ...page,
  errorElement: <LoadError />,
});

// The real header and footer, with the shapes of the page between them.
function PublicFirstLoad({ address }: { address: string }) {
  const waited = useWaited(true);
  return (
    <>
      <PublicFrame>
        <main id={mainId} tabIndex={-1} aria-busy="true" className={`grow ${waited ? '' : hiddenShapes}`}>
          <div aria-hidden="true">{publicSkeleton(address)}</div>
        </main>
      </PublicFrame>
      <LoadingLine waited={waited} />
    </>
  );
}

// Shown while the first page loads. Without it the router warns in the console. It belongs to the root
// route: the scroll handling then starts with the page there, and a reload keeps its place.
function FirstLoad() {
  const location = useLocation();
  // A link chosen meanwhile moves the shapes to its page.
  const address = plainAddress((useNavigation().location ?? location).pathname);
  return isAdminAddress(address) ? <AdminFirstLoad /> : <PublicFirstLoad address={address} />;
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
          ...innerPages.map((page) => pageRoute(page.address, page.title, sharedFile(notReadyFile, { page }))),
          pageRoute('*', notFoundTitle, notFoundRoute),
        ],
      },
      // A load error of the layout itself leaves the title the server sent.
      {
        ...adminLayoutRoute,
        // Without the layout there is no menu to keep, so the message stands alone.
        errorElement: (
          <main>
            <LoadError />
          </main>
        ),
        children: [
          adminRoute('/admin', dashboardRoute),
          ...adminNotReadyAddresses.map((address) => adminRoute(address, sharedFile(adminNotReadyFile, { address }))),
          adminRoute('/admin/*', adminNotFoundRoute),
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

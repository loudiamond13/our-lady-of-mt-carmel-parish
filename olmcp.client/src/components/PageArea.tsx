import { useEffect, type ReactNode } from 'react';
import { Outlet, useLocation, useNavigation, useRevalidator } from 'react-router';

import { useWaited } from '@/hooks/useWaited';

import { announce } from './Announcer';
import { mainId } from './SkipLink';

/** Said once for each wait (D-284). */
export const loadingWords = 'Loading.';

/** An address as the router matches it: any letter case, and a slash at the end. */
export const plainAddress = (pathname: string): string => pathname.toLowerCase().replace(/(?<=.)\/+$/, '');

/** The line of a first load. The app's one line is not on the page yet. */
export function LoadingLine({ waited }: { waited: boolean }) {
  return <output className="sr-only">{waited && loadingWords}</output>;
}

// Hides the open page while shapes show. It stays as it is when the load ends where it began, and nothing is put
// between it and the main area.
const hideOpenPage = '[&>:not([data-page-shapes])]:hidden';

type PageAreaProps = {
  /** The shapes of the page at an address, or null where this layout cannot draw them. */
  skeletonFor: (address: string) => ReactNode;
  className?: string;
  outletContext?: unknown;
};

/**
 * The main area of a layout, and the only part that changes with a page. While a page loads it is busy. After
 * a short wait it shows the shapes of that page in place of the one that was open.
 */
export function PageArea({ skeletonFor, className, outletContext }: PageAreaProps) {
  const navigation = useNavigation();
  const location = useLocation();
  // "Try again" of a load error loads the open page once more.
  const again = useRevalidator().state === 'loading';
  const loading = navigation.state !== 'idle' || again;
  const waited = useWaited(loading);
  const shapes = waited ? skeletonFor(plainAddress((navigation.location ?? location).pathname)) : null;

  // Taken off when the wait ends.
  useEffect(() => (waited ? announce(loadingWords) : undefined), [waited]);

  return (
    <main
      id={mainId}
      tabIndex={-1}
      aria-busy={loading || undefined}
      className={shapes === null ? className : `${className ?? ''} ${hideOpenPage}`}
    >
      <Outlet context={outletContext} />
      {shapes !== null && (
        <div aria-hidden="true" data-page-shapes="">
          {shapes}
        </div>
      )}
    </main>
  );
}

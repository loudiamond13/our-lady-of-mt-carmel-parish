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

  useEffect(() => {
    if (waited) announce(loadingWords);
  }, [waited]);

  return (
    <main id={mainId} tabIndex={-1} aria-busy={loading || undefined} className={className}>
      {/* The open page is only hidden, so it stays as it is when the load ends where it began. */}
      <div hidden={shapes !== null}>
        <Outlet context={outletContext} />
      </div>
      {shapes !== null && <div aria-hidden="true">{shapes}</div>}
    </main>
  );
}

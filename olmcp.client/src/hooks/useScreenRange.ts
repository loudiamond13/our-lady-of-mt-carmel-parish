import { useSyncExternalStore } from 'react';

export type ScreenRange = 'phone' | 'tablet' | 'desktop';

// The limits of index.css. By width only, also on a very low screen (D-275).
const fromTablet = window.matchMedia('(width >= 48rem)');
const fromDesktop = window.matchMedia('(width >= 80rem)');

function subscribe(changed: () => void) {
  for (const limit of [fromTablet, fromDesktop]) limit.addEventListener('change', changed);
  return () => {
    for (const limit of [fromTablet, fromDesktop]) limit.removeEventListener('change', changed);
  };
}

function rangeNow(): ScreenRange {
  if (fromDesktop.matches) return 'desktop';
  return fromTablet.matches ? 'tablet' : 'phone';
}

/** The screen range of the window now. */
export function useScreenRange(): ScreenRange {
  return useSyncExternalStore(subscribe, rangeNow);
}

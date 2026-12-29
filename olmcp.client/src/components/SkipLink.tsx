import type { MouseEvent } from 'react';

import { buttonClasses } from '@/ui/buttonClasses';

/** The id of the main area. A layout gives it to its main element, with tabIndex -1. */
export const mainId = 'main';

// Without a change of the address, which the router would read as a new page.
function toMain(event: MouseEvent) {
  event.preventDefault();
  const main = document.getElementById(mainId);
  main?.scrollIntoView();
  main?.focus({ preventScroll: true });
}

/** The first Tab stop of a layout. className names the surface it lies on, for the focus ring. */
export function SkipLink({ className }: { className?: string }) {
  return (
    <a
      href={`#${mainId}`}
      onClick={toMain}
      className={`${buttonClasses('secondary')} fixed top-2 left-[max(0.5rem,env(safe-area-inset-left))] z-50 not-focus:sr-only ${className ?? ''}`}
    >
      Skip to main content
    </a>
  );
}

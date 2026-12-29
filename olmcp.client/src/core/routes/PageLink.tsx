import type { ComponentProps } from 'react';
import { NavLink } from 'react-router';

import { pageFileAt } from './pageFiles';
import type { PageAddress } from './pageList';

declare global {
  interface Navigator {
    // Chromium reports it. Firefox and Safari do not.
    readonly connection?: { readonly saveData?: boolean; readonly effectiveType?: string };
  }
}

// D-268: nothing loads early with data saver on or on a 2G connection.
function sparesData() {
  const { connection } = navigator;
  return connection?.saveData === true || connection?.effectiveType === '2g' || connection?.effectiveType === 'slow-2g';
}

type PageLinkProps = Omit<ComponentProps<typeof NavLink>, 'to' | 'end' | 'reloadDocument'> & { to: PageAddress };

/**
 * Every link inside the app. Its page's file starts to load on pointer, focus or touch, and it is marked as the
 * current one on its own page.
 */
export function PageLink({ to, onPointerEnter, onFocus, onTouchStart, ...props }: PageLinkProps) {
  // It only reads, and says nothing when it fails: the click then shows the fault.
  const loadEarly = () => {
    if (!sparesData()) pageFileAt(to)().catch(() => {});
  };

  return (
    <NavLink
      {...props}
      to={to}
      end
      onPointerEnter={(event) => {
        loadEarly();
        onPointerEnter?.(event);
      }}
      onFocus={(event) => {
        loadEarly();
        onFocus?.(event);
      }}
      onTouchStart={(event) => {
        loadEarly();
        onTouchStart?.(event);
      }}
    />
  );
}

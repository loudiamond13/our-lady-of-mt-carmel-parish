import type { ComponentProps } from 'react';

import { PageLink } from '@/core/routes/PageLink';

import { phoneMenu } from './publicMenus';

/** The sheet of "More" (D-295). It is not a dialog: the page behind stays usable. */
export function MoreSheet(props: ComponentProps<'nav'>) {
  return (
    <nav
      {...props}
      aria-label="More"
      className="min-h-0 scroll-py-1.5 overflow-y-auto rounded-t-sheet bg-surface forced-colors:border-t pt-3.5 pr-[max(1.25rem,env(safe-area-inset-right))] pb-2 pl-[max(1.25rem,env(safe-area-inset-left))] shadow-sheet"
    >
      <ul>
        {phoneMenu.map(({ name, address }) => (
          <li key={address} className="border-b border-divider">
            <PageLink
              to={address}
              className="flex min-h-12 items-center text-base font-semibold text-ink hover:text-navy active:text-navy"
            >
              {name}
            </PageLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

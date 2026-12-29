import { Outlet } from 'react-router';

import { mainId, SkipLink } from '@/components/SkipLink';
import { PublicFooter } from '@/modules/public/components/PublicFooter';
import { PublicHeader } from '@/modules/public/components/PublicHeader';

export default function PublicLayout() {
  return (
    // A short page keeps the footer at the bottom of the screen.
    <div className="flex min-h-dvh flex-col">
      <SkipLink className="surface-navy" />
      <PublicHeader />
      <main id={mainId} tabIndex={-1} className="grow">
        <Outlet />
      </main>
      <PublicFooter />
    </div>
  );
}

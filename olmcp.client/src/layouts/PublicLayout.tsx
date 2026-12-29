import { Outlet } from 'react-router';

import { mainId, SkipLink } from '@/components/SkipLink';
import { useScreenRange } from '@/hooks/useScreenRange';
import { BottomMenu } from '@/modules/public/components/BottomMenu';
import { PublicFooter } from '@/modules/public/components/PublicFooter';
import { PublicHeader } from '@/modules/public/components/PublicHeader';

export default function PublicLayout() {
  const range = useScreenRange();

  return (
    // A short page keeps the footer at the bottom of the screen.
    <div className="flex min-h-dvh flex-col">
      <SkipLink className="surface-navy" />
      <PublicHeader />
      <main id={mainId} tabIndex={-1} className="grow">
        <Outlet />
      </main>
      {/* D-273: the room is part of the footer, so it is navy down to the bottom menu. */}
      <PublicFooter className="max-md:pb-menu-room" />
      {range === 'phone' && <BottomMenu />}
    </div>
  );
}

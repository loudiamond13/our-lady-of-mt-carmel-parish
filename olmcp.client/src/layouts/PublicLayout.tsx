import { Outlet } from 'react-router';

import { mainId, SkipLink } from '@/components/SkipLink';
import { PublicHeader } from '@/modules/public/components/PublicHeader';

export default function PublicLayout() {
  return (
    <>
      <SkipLink className="surface-navy" />
      <PublicHeader />
      <main id={mainId} tabIndex={-1}>
        <Outlet />
      </main>
    </>
  );
}

import { Outlet } from 'react-router';

import { mainId, SkipLink } from '@/components/SkipLink';
import { useScreenRange } from '@/hooks/useScreenRange';
import { AdminSidebar } from '@/modules/admin/components/AdminSidebar';

export default function AdminLayout() {
  const range = useScreenRange();

  return (
    <div className="surface-admin flex min-h-dvh bg-page-admin">
      {/* It lies on the white sidebar. */}
      <SkipLink className="surface-light" />
      {range !== 'phone' && <AdminSidebar strip={range === 'tablet'} />}
      {/* D-270: the work area grows with the screen. */}
      <main
        id={mainId}
        tabIndex={-1}
        className="min-w-0 grow md:px-7 md:pt-7 md:pb-8 xl:px-[clamp(1rem,2.6vw,2.5rem)] xl:pt-8 xl:pb-10"
      >
        <Outlet />
      </main>
    </div>
  );
}

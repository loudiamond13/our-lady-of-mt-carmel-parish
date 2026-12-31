import { PageArea } from '@/components/PageArea';
import { SkipLink } from '@/components/SkipLink';
import { useScreenRange } from '@/hooks/useScreenRange';
import { AdminLoadMessage } from '@/modules/admin/components/AdminMessage';
import { AdminPhoneHeader } from '@/modules/admin/components/AdminPhoneHeader';
import { AdminSidebar } from '@/modules/admin/components/AdminSidebar';
import { adminSkeleton } from '@/modules/admin/components/AdminSkeletons';

export default function AdminLayout() {
  const range = useScreenRange();

  return (
    <div className="surface-admin to-edges flex min-h-dvh flex-col bg-page-admin md:flex-row">
      {/* It lies on the navy header of a phone, else on the white sidebar. */}
      <SkipLink className={range === 'phone' ? 'surface-navy' : 'surface-light'} />
      {range === 'phone' ? <AdminPhoneHeader /> : <AdminSidebar strip={range === 'tablet'} />}
      {/* D-270: the work area grows with the screen. */}
      {/* The load error of a page takes the look and the tab title of the admin portal. */}
      <PageArea
        className="min-w-0 grow md:px-7 md:pt-7 md:pb-8 xl:px-[clamp(1rem,2.6vw,2.5rem)] xl:pt-8 xl:pb-10"
        skeletonFor={adminSkeleton}
        outletContext={AdminLoadMessage}
      />
    </div>
  );
}

import type { ReactNode } from 'react';

import { isAdminAddress } from '@/core/routes/pageFiles';
import { notFoundHeading, notFoundText, notReadyText } from '@/core/routes/pageList';
import { useScreenRange } from '@/hooks/useScreenRange';
import { SkeletonLine } from '@/ui/Skeleton';

import { adminPageList } from '../pages/adminPageList';
import { AdminMessage } from './AdminMessage';

function AdminSkeleton({ address }: { address: string }) {
  // The heading lies on the navy header of a phone.
  const phone = useScreenRange() === 'phone';
  const page = adminPageList.find((known) => known.address === address);
  return (
    <AdminMessage
      heading={<SkeletonLine surface={phone ? 'navy' : 'page'}>{page?.heading ?? notFoundHeading}</SkeletonLine>}
      headingRef={null}
      text={<SkeletonLine surface="panel">{page ? notReadyText : notFoundText}</SkeletonLine>}
    />
  );
}

/** The shapes of the admin page at an address. None for an address outside the admin portal. */
export function adminSkeleton(address: string): ReactNode {
  return isAdminAddress(address) ? <AdminSkeleton address={address} /> : null;
}
